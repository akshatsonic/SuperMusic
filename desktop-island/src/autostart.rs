#[cfg(target_os = "windows")]
mod platform {
    use windows::core::PCWSTR;
    use windows::Win32::System::Registry::{
        RegCloseKey, RegCreateKeyExW, RegDeleteValueW, RegOpenKeyExW, RegQueryValueExW,
        RegSetValueExW, HKEY, HKEY_CURRENT_USER, KEY_QUERY_VALUE, KEY_SET_VALUE,
        REG_OPTION_NON_VOLATILE, REG_SZ,
    };

    const RUN_SUBKEY: &str = "Software\\Microsoft\\Windows\\CurrentVersion\\Run";
    const VALUE_NAME: &str = "SuperMusicIsland";

    fn to_wide(s: &str) -> Vec<u16> {
        s.encode_utf16().chain(std::iter::once(0)).collect()
    }

    pub fn is_enabled() -> bool {
        unsafe {
            let subkey = to_wide(RUN_SUBKEY);
            let value = to_wide(VALUE_NAME);
            let mut hkey = HKEY::default();
            if RegOpenKeyExW(
                HKEY_CURRENT_USER,
                PCWSTR(subkey.as_ptr()),
                0,
                KEY_QUERY_VALUE,
                &mut hkey,
            )
            .is_err()
            {
                return false;
            }
            let exists = RegQueryValueExW(
                hkey,
                PCWSTR(value.as_ptr()),
                None,
                None,
                None,
                None,
            )
            .is_ok();
            let _ = RegCloseKey(hkey);
            exists
        }
    }

    pub fn set_enabled(enable: bool) -> bool {
        unsafe {
            let subkey = to_wide(RUN_SUBKEY);
            let value = to_wide(VALUE_NAME);
            let mut hkey = HKEY::default();
            if RegOpenKeyExW(
                HKEY_CURRENT_USER,
                PCWSTR(subkey.as_ptr()),
                0,
                KEY_SET_VALUE,
                &mut hkey,
            )
            .is_err()
            {
                return false;
            }

            let ok = if enable {
                if let Ok(exe_path) = std::env::current_exe() {
                    let cmd = format!("\"{}\"", exe_path.display());
                    let wide = to_wide(&cmd);
                    let byte_len = wide.len() * 2;
                    let bytes =
                        std::slice::from_raw_parts(wide.as_ptr() as *const u8, byte_len);
                    RegSetValueExW(hkey, PCWSTR(value.as_ptr()), 0, REG_SZ, Some(bytes)).is_ok()
                } else {
                    false
                }
            } else {
                RegDeleteValueW(hkey, PCWSTR(value.as_ptr())).is_ok()
            };

            let _ = RegCloseKey(hkey);
            ok
        }
    }

    pub fn register_url_protocol() {
        let Ok(exe_path) = std::env::current_exe() else {
            return;
        };

        unsafe {
            let root_subkey = to_wide("Software\\Classes\\supermusic-island");
            let mut hroot = HKEY::default();
            if RegCreateKeyExW(
                HKEY_CURRENT_USER,
                PCWSTR(root_subkey.as_ptr()),
                0,
                PCWSTR::null(),
                REG_OPTION_NON_VOLATILE,
                KEY_SET_VALUE,
                None,
                &mut hroot,
                None,
            )
            .is_ok()
            {
                let desc = to_wide("URL:SuperMusic HyperOS Island Protocol");
                let desc_bytes =
                    std::slice::from_raw_parts(desc.as_ptr() as *const u8, desc.len() * 2);
                let _ = RegSetValueExW(hroot, PCWSTR::null(), 0, REG_SZ, Some(desc_bytes));

                let proto_name = to_wide("URL Protocol");
                let empty = to_wide("");
                let empty_bytes =
                    std::slice::from_raw_parts(empty.as_ptr() as *const u8, empty.len() * 2);
                let _ = RegSetValueExW(
                    hroot,
                    PCWSTR(proto_name.as_ptr()),
                    0,
                    REG_SZ,
                    Some(empty_bytes),
                );
                let _ = RegCloseKey(hroot);
            }

            let cmd_subkey =
                to_wide("Software\\Classes\\supermusic-island\\shell\\open\\command");
            let mut hcmd = HKEY::default();
            if RegCreateKeyExW(
                HKEY_CURRENT_USER,
                PCWSTR(cmd_subkey.as_ptr()),
                0,
                PCWSTR::null(),
                REG_OPTION_NON_VOLATILE,
                KEY_SET_VALUE,
                None,
                &mut hcmd,
                None,
            )
            .is_ok()
            {
                let cmd = to_wide(&format!("\"{}\" \"%1\"", exe_path.display()));
                let cmd_bytes =
                    std::slice::from_raw_parts(cmd.as_ptr() as *const u8, cmd.len() * 2);
                let _ = RegSetValueExW(hcmd, PCWSTR::null(), 0, REG_SZ, Some(cmd_bytes));
                let _ = RegCloseKey(hcmd);
            }
        }
    }
}

#[cfg(target_os = "linux")]
mod platform {
    use std::path::PathBuf;
    use std::process::Command;

    fn autostart_path() -> Option<PathBuf> {
        let base = std::env::var_os("XDG_CONFIG_HOME")
            .map(PathBuf::from)
            .or_else(|| std::env::var_os("HOME").map(|h| PathBuf::from(h).join(".config")))?;
        Some(base.join("autostart").join("supermusic-island.desktop"))
    }

    pub fn is_enabled() -> bool {
        autostart_path().map(|p| p.exists()).unwrap_or(false)
    }

    pub fn set_enabled(enable: bool) -> bool {
        let Some(path) = autostart_path() else {
            return false;
        };
        if !enable {
            return !path.exists() || std::fs::remove_file(&path).is_ok();
        }
        let Ok(exe_path) = std::env::current_exe() else {
            return false;
        };
        if let Some(parent) = path.parent() {
            let _ = std::fs::create_dir_all(parent);
        }
        let entry = format!(
            "[Desktop Entry]\nType=Application\nName=SuperMusic Island\nComment=Frameless HyperOS Dynamic Island for YouTube Music\nExec=\"{}\"\nTerminal=false\nX-GNOME-Autostart-enabled=true\n",
            exe_path.display()
        );
        std::fs::write(&path, entry).is_ok()
    }

    pub fn register_url_protocol() {
        let Ok(exe_path) = std::env::current_exe() else {
            return;
        };
        let Some(base) = std::env::var_os("XDG_DATA_HOME")
            .map(PathBuf::from)
            .or_else(|| {
                std::env::var_os("HOME").map(|h| PathBuf::from(h).join(".local").join("share"))
            })
        else {
            return;
        };
        let apps_dir = base.join("applications");
        let _ = std::fs::create_dir_all(&apps_dir);
        let desktop_path = apps_dir.join("supermusic-island.desktop");
        let entry = format!(
            "[Desktop Entry]\nType=Application\nName=SuperMusic Island\nExec=\"{}\" %u\nTerminal=false\nNoDisplay=true\nMimeType=x-scheme-handler/supermusic-island;\n",
            exe_path.display()
        );
        if std::fs::write(&desktop_path, entry).is_ok() {
            let _ = Command::new("xdg-mime")
                .args([
                    "default",
                    "supermusic-island.desktop",
                    "x-scheme-handler/supermusic-island",
                ])
                .status();
        }
    }
}

pub fn is_enabled() -> bool {
    platform::is_enabled()
}

pub fn set_enabled(enable: bool) -> bool {
    platform::set_enabled(enable)
}

/// Registers the user-level `supermusic-island://` URL protocol so the
/// SuperMusic browser extension can launch/wake the Desktop Island in 1 click.
pub fn register_url_protocol() {
    platform::register_url_protocol();
}
