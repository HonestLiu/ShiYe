use crate::library::{self, err, Result};
use serde_json::{json, Value};
use std::{
    fs,
    io::{Read, Write},
    path::Path,
};
const HOST: &str = "io.local.archive_reader";
pub fn read_frame(stream: &mut impl Read) -> Result<Value> {
    let mut size = [0; 4];
    stream.read_exact(&mut size).map_err(err)?;
    let size = u32::from_le_bytes(size) as usize;
    if size > 2 * 1024 * 1024 {
        return Err("通信消息过大".into());
    }
    let mut bytes = vec![0; size];
    stream.read_exact(&mut bytes).map_err(err)?;
    serde_json::from_slice(&bytes).map_err(err)
}
pub fn write_frame(stream: &mut impl Write, value: &Value) -> Result<()> {
    let bytes = serde_json::to_vec(value).map_err(err)?;
    stream
        .write_all(&(bytes.len() as u32).to_le_bytes())
        .map_err(err)?;
    stream.write_all(&bytes).map_err(err)?;
    stream.flush().map_err(err)
}
#[cfg(unix)]
pub fn serve(root: std::path::PathBuf, app: tauri::AppHandle) -> Result<()> {
    use std::os::unix::{fs::PermissionsExt, net::UnixListener};
    let socket = root.join("reader.sock");
    let _ = fs::remove_file(&socket);
    let listener = UnixListener::bind(&socket).map_err(err)?;
    fs::set_permissions(&socket, fs::Permissions::from_mode(0o600)).map_err(err)?;
    std::thread::spawn(move || {
        for mut stream in listener.incoming().flatten() {
            let _ = stream.set_read_timeout(Some(std::time::Duration::from_secs(20)));
            handle_stream(&mut stream, &root, &app);
        }
    });
    Ok(())
}

#[cfg(target_os = "windows")]
pub fn serve(root: std::path::PathBuf, app: tauri::AppHandle) -> Result<()> {
    use std::net::TcpListener;
    let listener = TcpListener::bind((std::net::Ipv4Addr::LOCALHOST, 0)).map_err(err)?;
    let token = format!(
        "{}{}",
        uuid::Uuid::new_v4().simple(),
        uuid::Uuid::new_v4().simple()
    );
    atomic_write(
        &root.join("reader-endpoint.json"),
        &serde_json::to_vec(
            &json!({"port": listener.local_addr().map_err(err)?.port(), "token": token}),
        )
        .map_err(err)?,
        false,
    )?;
    std::thread::spawn(move || {
        for mut stream in listener.incoming().flatten() {
            let _ = stream.set_read_timeout(Some(std::time::Duration::from_secs(20)));
            if read_frame(&mut stream)
                .ok()
                .as_ref()
                .and_then(|v| v["token"].as_str().map(str::to_owned))
                .as_deref()
                != Some(token.as_str())
            {
                continue;
            }
            handle_stream(&mut stream, &root, &app);
        }
    });
    Ok(())
}

fn handle_stream(stream: &mut (impl Read + Write), root: &Path, app: &tauri::AppHandle) {
    use tauri::{Emitter, Manager};
    let result = read_frame(&mut *stream).and_then(|req| {
        if req["action"] == "show" {
            let handle = app.clone();
            let _ = app.run_on_main_thread(move || {
                let _ = crate::service::show_main(&handle);
            });
            return Ok(json!({"ok":true}));
        }
        if req["action"]
            .as_str()
            .is_some_and(|a| a.starts_with("connection_"))
        {
            let mut response = app
                .state::<crate::connections::Monitor>()
                .receive(&root, &req)?;
            response["readingRevision"] = json!(crate::reading::revision(&root));
            return Ok(response);
        }
        let committed = req["action"] == "commit";
        let reading_changed = if req["action"] == "reading_merge" {
            req["url"].as_str().map(str::to_owned)
        } else {
            None
        };
        let before_reading = crate::reading::revision(&root);
        let hello = req["action"] == "hello";
        #[cfg(target_os = "macos")]
        let inspect_policy = req["includePolicy"] == true;
        let inspect_connections = req["includeConnections"] == true;
        let mut value = {
            let _g = crate::icloud::LOCK.lock().map_err(err)?;
            library::dispatch(&root, req)?
        };
        if let Some(url) =
            reading_changed.filter(|_| before_reading != crate::reading::revision(&root))
        {
            let _ = app.emit("reading-changed", json!({"url":url}));
            let _ = app.emit("library-changed", json!({}));
        }
        if hello {
            if inspect_connections {
                value["connections"] =
                    app.state::<crate::connections::Monitor>().snapshot(&root)?;
            }
            value["lightweight"] = crate::service::settings(&root)["lightweight"].clone();
            value["readerOpen"] = json!(app.get_webview_window("main").is_some());
            value["workerActive"] = json!(app.get_webview_window("worker").is_some());
            value["dockExpected"] = json!(crate::service::dock_visible(
                crate::service::settings(&root)["lightweight"] == true,
                ["main", "settings"]
                    .iter()
                    .any(|n| app.get_webview_window(n).is_some())
            ));
            #[cfg(target_os = "macos")]
            if inspect_policy {
                let (tx, rx) = std::sync::mpsc::channel();
                let _ = app.run_on_main_thread(move || {
                    use objc2_app_kit::{NSApplication, NSApplicationActivationPolicy};
                    if let Some(mtm) = objc2::MainThreadMarker::new() {
                        let _ = tx.send(
                            NSApplication::sharedApplication(mtm).activationPolicy()
                                == NSApplicationActivationPolicy::Regular,
                        );
                    }
                });
                if let Ok(visible) = rx.recv_timeout(std::time::Duration::from_secs(2)) {
                    value["dockVisible"] = json!(visible);
                }
            }
        }
        if committed {
            if value["jobId"].is_string() {
                let handle = app.clone();
                let _ = app.run_on_main_thread(move || {
                    let _ = crate::service::ensure_worker(&handle);
                });
            }
            let _ = app.emit("library-changed", &value);
        }
        Ok(value)
    });
    let response = match result {
        Ok(data) => json!({"data":data}),
        Err(error) => json!({"error":error}),
    };
    let _ = write_frame(&mut *stream, &response);
}

#[cfg(unix)]
pub fn call(root: &Path, req: &Value) -> Result<Value> {
    use std::os::unix::net::UnixStream;
    let mut stream = UnixStream::connect(root.join("reader.sock")).map_err(err)?;
    stream
        .set_read_timeout(Some(std::time::Duration::from_secs(120)))
        .map_err(err)?;
    write_frame(&mut stream, req)?;
    read_frame(&mut stream)
}
#[cfg(target_os = "windows")]
pub fn call(root: &Path, req: &Value) -> Result<Value> {
    use std::net::{Ipv4Addr, SocketAddrV4, TcpStream};
    let endpoint: Value =
        serde_json::from_slice(&fs::read(root.join("reader-endpoint.json")).map_err(err)?)
            .map_err(err)?;
    let port = endpoint["port"]
        .as_u64()
        .and_then(|p| u16::try_from(p).ok())
        .ok_or("无效连接端口")?;
    let token = endpoint["token"].as_str().ok_or("无效连接令牌")?;
    let mut stream = TcpStream::connect_timeout(
        &SocketAddrV4::new(Ipv4Addr::LOCALHOST, port).into(),
        std::time::Duration::from_secs(2),
    )
    .map_err(err)?;
    stream
        .set_read_timeout(Some(std::time::Duration::from_secs(120)))
        .map_err(err)?;
    write_frame(&mut stream, &json!({"token": token}))?;
    write_frame(&mut stream, req)?;
    read_frame(&mut stream)
}
pub fn native_host() -> Result<()> {
    let root = library::root();
    let origin = std::env::args().nth(1).unwrap_or_default();
    let origin = if origin == "--native-host" {
        std::env::args().nth(2).unwrap_or_default()
    } else {
        origin
    };
    let allowed: Vec<String> =
        serde_json::from_slice(&fs::read(root.join("origins.json")).map_err(err)?).map_err(err)?;
    if !allowed.contains(&origin) {
        return Err("扩展未配对".into());
    }
    let mut input = std::io::stdin().lock();
    let mut output = std::io::stdout().lock();
    let first = read_frame(&mut input)?;
    let presence = first["action"] == "connection_open";
    if call(&root, &json!({"action":"hello"})).is_err() {
        // Cancelling a transfer is local cleanup and must not relaunch a stopped app.
        if first["action"] == "abort" {
            let result = {
                let _g = crate::icloud::LOCK.lock().map_err(err)?;
                library::dispatch(&root, first)?
            };
            write_frame(&mut output, &json!({"data":result}))?;
            return Ok(());
        }
        if presence {
            return Err("客户端未运行，等待下一次主动连接".into());
        }
        let exe = std::env::current_exe().map_err(err)?;
        #[cfg(target_os = "macos")]
        {
            if let Some(app) = exe
                .ancestors()
                .find(|p| p.extension().is_some_and(|e| e == "app"))
            {
                std::process::Command::new("/usr/bin/open")
                    .arg("-g")
                    .arg(app)
                    .arg("--args")
                    .arg("--background")
                    .spawn()
                    .map_err(err)?;
            } else {
                std::process::Command::new(&exe)
                    .arg("--background")
                    .stdin(std::process::Stdio::null())
                    .stdout(std::process::Stdio::null())
                    .stderr(std::process::Stdio::null())
                    .spawn()
                    .map_err(err)?;
            }
        }
        #[cfg(not(target_os = "macos"))]
        {
            std::process::Command::new(&exe)
                .arg("--background")
                .stdin(std::process::Stdio::null())
                .stdout(std::process::Stdio::null())
                .stderr(std::process::Stdio::null())
                .spawn()
                .map_err(err)?;
        }
        let mut connected = false;
        for _ in 0..300 {
            if call(&root, &json!({"action":"hello"})).is_ok() {
                connected = true;
                break;
            }
            std::thread::sleep(std::time::Duration::from_millis(50));
        }
        if !connected {
            return Err("客户端启动超时，请手动打开拾页后重试".into());
        }
    }
    let session = uuid::Uuid::new_v4().to_string();
    let mut next = Some(first);
    let result = (|| -> Result<()> {
        loop {
            let req = if let Some(r) = next.take() {
                r
            } else {
                match read_frame(&mut input) {
                    Ok(r) => r,
                    Err(_) => break,
                }
            };
            let action = req["action"].as_str().unwrap_or("");
            let response = if presence {
                if !["connection_open", "connection_heartbeat", "connection_pong"].contains(&action)
                {
                    json!({"error":"此通道仅用于连接检测"})
                } else {
                    let mut trusted = req.clone();
                    trusted["origin"] = json!(origin);
                    trusted["sessionId"] = json!(session);
                    call(&root, &trusted).unwrap_or_else(|e| json!({"error":e}))
                }
            } else {
                if action.starts_with("connection_") {
                    json!({"error":"连接检测必须使用独立通道"})
                } else {
                    let r = call(&root, &req).unwrap_or_else(|e| json!({"error":e}));
                    if r["data"].is_object() {
                        let _ = call(
                            &root,
                            &json!({"action":"connection_recent","origin":origin}),
                        );
                    }
                    r
                }
            };
            write_frame(&mut output, &response)?;
            if response["error"].is_string() {
                break;
            }
        }
        Ok(())
    })();
    if presence {
        let _ = call(
            &root,
            &json!({"action":"connection_closed","origin":origin,"sessionId":session}),
        );
    }
    result?;
    Ok(())
}
pub fn register(root: &Path, id: &str) -> Result<Value> {
    if id.len() != 32 || !id.bytes().all(|c| (b'a'..=b'p').contains(&c)) {
        return Err("扩展ID应为32位a-p字母，可在扩展设置页复制".into());
    }
    {
        let origin = format!("chrome-extension://{id}/");
        let path = root.join("origins.json");
        let mut origins: Vec<String> = fs::read(&path)
            .ok()
            .and_then(|b| serde_json::from_slice(&b).ok())
            .unwrap_or_default();
        if !origins.contains(&origin) {
            origins.push(origin)
        }
        atomic_write(
            &path,
            &serde_json::to_vec_pretty(&origins).map_err(err)?,
            false,
        )?;
        // A launcher keeps Native Messaging stdout free of application diagnostics.
        #[cfg(unix)]
        let launcher = root.join("native-host");
        let exe = std::env::current_exe().map_err(err)?;
        #[cfg(unix)]
        let quoted = exe.to_string_lossy().replace('\'', "'\\''");
        #[cfg(unix)]
        atomic_write(
            &launcher,
            format!("#!/bin/sh\nexec '{quoted}' --native-host \"$@\"\n").as_bytes(),
            true,
        )?;
        #[cfg(target_os = "windows")]
        let launcher = exe;
        let manifest = json!({"name":HOST,"description":"拾页客户端连接","path":launcher,"type":"stdio","allowed_origins":origins});
        #[cfg(target_os = "windows")]
        {
            let manifest_path = root.join(format!("{HOST}.json"));
            atomic_write(
                &manifest_path,
                &serde_json::to_vec_pretty(&manifest).map_err(err)?,
                false,
            )?;
            let status = std::process::Command::new("reg.exe")
                .args([
                    "add",
                    r"HKCU\Software\Google\Chrome\NativeMessagingHosts\io.local.archive_reader",
                    "/ve",
                    "/t",
                    "REG_SZ",
                    "/d",
                ])
                .arg(&manifest_path)
                .arg("/f")
                .status()
                .map_err(err)?;
            if !status.success() {
                return Err("无法注册 Chrome Native Messaging 主机".into());
            }
            return Ok(json!({"browsers":["Chrome"],"id":id}));
        }
        #[cfg(unix)]
        {
            let base = browser_base();
            let mut registered = Vec::new();
            for (browser, _) in BROWSERS {
                let dir = base.join(browser).join("NativeMessagingHosts");
                if base.join(browser).exists() {
                    fs::create_dir_all(&dir).map_err(err)?;
                    atomic_write(
                        &dir.join(format!("{HOST}.json")),
                        &serde_json::to_vec_pretty(&manifest).map_err(err)?,
                        false,
                    )?;
                    registered.push(browser);
                }
            }
            Ok(json!({"browsers":registered,"id":id}))
        }
    }
}

#[cfg(target_os = "macos")]
const BROWSERS: &[(&str, &str)] = &[
    ("Google/Chrome", "Chrome"),
    ("Google/Chrome Beta", "Chrome Beta"),
    ("Google/Chrome Dev", "Chrome Dev"),
    ("Google/Chrome Canary", "Chrome Canary"),
    ("Microsoft Edge", "Edge"),
    ("Microsoft Edge Beta", "Edge Beta"),
    ("BraveSoftware/Brave-Browser", "Brave"),
    ("Chromium", "Chromium"),
    ("net.imput.helium", "Helium"),
    ("Arc/User Data", "Arc"),
    ("com.operasoftware.Opera", "Opera"),
];
#[cfg(target_os = "linux")]
const BROWSERS: &[(&str, &str)] = &[("google-chrome", "Chrome")];
#[cfg(unix)]
fn browser_base() -> std::path::PathBuf {
    std::env::var_os("ARCHIVE_READER_BROWSER_ROOT")
        .map(Into::into)
        .unwrap_or_else(|| {
            let home = std::path::PathBuf::from(std::env::var_os("HOME").unwrap_or_default());
            #[cfg(target_os = "macos")]
            {
                home.join("Library/Application Support")
            }
            #[cfg(target_os = "linux")]
            {
                std::env::var_os("XDG_CONFIG_HOME")
                    .map(std::path::PathBuf::from)
                    .unwrap_or_else(|| home.join(".config"))
            }
        })
}
#[cfg(unix)]
pub fn audit(root: &Path, id: &str) -> Vec<Value> {
    let base = browser_base();
    let origin = format!("chrome-extension://{id}/");
    BROWSERS
        .iter()
        .filter(|(dir, _)| base.join(dir).exists())
        .map(|(dir, name)| {
            let path = base
                .join(dir)
                .join("NativeMessagingHosts")
                .join(format!("{HOST}.json"));
            let v: Option<Value> = fs::read(&path)
                .ok()
                .and_then(|b| serde_json::from_slice(&b).ok());
            let status = match v {
                None => {
                    if path.exists() {
                        "invalid"
                    } else {
                        "missing"
                    }
                }
                Some(ref v) if v["name"] != HOST || v["type"] != "stdio" => "invalid",
                Some(ref v)
                    if !v["allowed_origins"]
                        .as_array()
                        .is_some_and(|a| a.contains(&json!(origin))) =>
                {
                    "id_missing"
                }
                Some(ref v)
                    if v["path"].as_str() != root.join("native-host").to_str()
                        || !launcher_usable(root) =>
                {
                    "path_invalid"
                }
                Some(_) => "configured",
            };
            json!({"browser":name,"status":status})
        })
        .collect()
}
#[cfg(target_os = "windows")]
pub fn audit(root: &Path, id: &str) -> Vec<Value> {
    let path = root.join(format!("{HOST}.json"));
    let value: Option<Value> = fs::read(&path)
        .ok()
        .and_then(|b| serde_json::from_slice(&b).ok());
    let registry = std::process::Command::new("reg.exe")
        .args([
            "query",
            r"HKCU\Software\Google\Chrome\NativeMessagingHosts\io.local.archive_reader",
            "/ve",
        ])
        .output();
    let registered = registry
        .ok()
        .filter(|o| o.status.success())
        .is_some_and(|o| {
            String::from_utf8_lossy(&o.stdout).contains(&path.to_string_lossy().to_string())
        });
    let status = match value {
        None => "missing",
        Some(_) if !registered => "missing",
        Some(ref v) if v["name"] != HOST || v["type"] != "stdio" => "invalid",
        Some(ref v)
            if !v["allowed_origins"]
                .as_array()
                .is_some_and(|a| a.contains(&json!(format!("chrome-extension://{id}/")))) =>
        {
            "id_missing"
        }
        Some(ref v)
            if v["path"].as_str()
                != std::env::current_exe()
                    .ok()
                    .as_deref()
                    .and_then(Path::to_str) =>
        {
            "path_invalid"
        }
        Some(_) => "configured",
    };
    vec![json!({"browser":"Chrome", "status":status})]
}
pub fn unregister(root: &Path, id: &str) -> Result<()> {
    if id.len() != 32 || !id.bytes().all(|c| (b'a'..=b'p').contains(&c)) {
        return Err("无效扩展ID".into());
    }
    let origin = format!("chrome-extension://{id}/");
    let mut allowed = crate::connections::origins(root);
    allowed.retain(|o| o != &origin);
    atomic_write(
        &root.join("origins.json"),
        &serde_json::to_vec_pretty(&allowed).map_err(err)?,
        false,
    )?;
    #[cfg(unix)]
    for (dir, _) in BROWSERS {
        let path = browser_base()
            .join(dir)
            .join("NativeMessagingHosts")
            .join(format!("{HOST}.json"));
        if let Ok(b) = fs::read(&path) {
            if let Ok(mut v) = serde_json::from_slice::<Value>(&b) {
                if let Some(a) = v["allowed_origins"].as_array_mut() {
                    a.retain(|o| o.as_str() != Some(&origin));
                    atomic_write(&path, &serde_json::to_vec_pretty(&v).map_err(err)?, false)?;
                }
            }
        }
    }
    #[cfg(target_os = "windows")]
    {
        let path = root.join(format!("{HOST}.json"));
        if let Ok(bytes) = fs::read(&path) {
            if let Ok(mut manifest) = serde_json::from_slice::<Value>(&bytes) {
                manifest["allowed_origins"] = json!(allowed);
                atomic_write(
                    &path,
                    &serde_json::to_vec_pretty(&manifest).map_err(err)?,
                    false,
                )?;
            }
        }
    }
    Ok(())
}

#[cfg(unix)]
fn launcher_usable(root: &Path) -> bool {
    let path = root.join("native-host");
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        if !fs::metadata(&path).is_ok_and(|m| m.is_file() && m.permissions().mode() & 0o111 != 0) {
            return false;
        }
    }
    let Ok(exe) = std::env::current_exe() else {
        return false;
    };
    let quoted = exe.to_string_lossy().replace('\'', "'\\''");
    fs::read_to_string(path).is_ok_and(|s| s.contains(&format!("exec '{quoted}' --native-host")))
}

#[cfg(all(test, unix))]
mod tests {
    use super::*;
    #[test]
    fn registrations_keep_multiple_ids() {
        let base = std::env::temp_dir().join(uuid::Uuid::new_v4().to_string());
        let root = base.join("client");
        let browsers = base.join("browsers");
        fs::create_dir_all(&root).unwrap();
        for (p, _) in BROWSERS {
            fs::create_dir_all(browsers.join(p)).unwrap();
        }
        let previous = std::env::var_os("ARCHIVE_READER_BROWSER_ROOT");
        std::env::set_var("ARCHIVE_READER_BROWSER_ROOT", &browsers);
        let a = "a".repeat(32);
        let b = "b".repeat(32);
        register(&root, &a).unwrap();
        register(&root, &b).unwrap();
        assert!(audit(&root, &a).iter().all(|v| v["status"] == "configured"));
        assert_eq!(crate::connections::origins(&root).len(), 2);
        unregister(&root, &a).unwrap();
        assert_eq!(
            crate::connections::origins(&root),
            vec![format!("chrome-extension://{b}/")]
        );
        assert!(audit(&root, &b).iter().all(|v| v["status"] == "configured"));
        assert!(audit(&root, &a).iter().all(|v| v["status"] == "id_missing"));
        fs::write(root.join("native-host"), "stale launcher").unwrap();
        assert!(audit(&root, &b)
            .iter()
            .all(|v| v["status"] == "path_invalid"));
        if let Some(v) = previous {
            std::env::set_var("ARCHIVE_READER_BROWSER_ROOT", v);
        } else {
            std::env::remove_var("ARCHIVE_READER_BROWSER_ROOT");
        }
        fs::remove_dir_all(base).unwrap();
    }
}

fn atomic_write(path: &Path, bytes: &[u8], _executable: bool) -> Result<()> {
    let temp = path.with_extension(format!("{}.tmp", uuid::Uuid::new_v4()));
    let result = (|| -> Result<()> {
        let mut f = fs::OpenOptions::new()
            .create_new(true)
            .write(true)
            .open(&temp)
            .map_err(err)?;
        f.write_all(bytes).map_err(err)?;
        drop(f);
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            fs::set_permissions(
                &temp,
                fs::Permissions::from_mode(if _executable { 0o700 } else { 0o600 }),
            )
            .map_err(err)?;
        }
        fs::rename(&temp, path).map_err(err)
    })();
    if result.is_err() {
        let _ = fs::remove_file(temp);
    }
    result
}

#[cfg(test)]
mod atomic_write_tests {
    use super::*;

    #[test]
    fn creates_and_replaces_existing_file() {
        let root = std::env::temp_dir().join(format!("reader-atomic-{}", uuid::Uuid::new_v4()));
        fs::create_dir_all(&root).unwrap();
        let path = root.join("host.json");
        atomic_write(&path, b"first", false).unwrap();
        atomic_write(&path, b"second", false).unwrap();
        assert_eq!(fs::read(path).unwrap(), b"second");
        fs::remove_dir_all(root).unwrap();
    }
}
