use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex, OnceLock};
use std::thread;

use windows::core::PCWSTR;
use windows::Win32::Foundation::{BOOL, HWND, LPARAM, LRESULT, POINT, WPARAM};
use windows::Win32::Graphics::Gdi::{
    CreateBitmap, CreateDIBSection, DeleteObject, BITMAPINFO, BITMAPINFOHEADER, BI_RGB,
    DIB_RGB_COLORS, HBITMAP,
};
use windows::Win32::System::LibraryLoader::GetModuleHandleW;
use windows::Win32::UI::Shell::{
    Shell_NotifyIconW, NIF_ICON, NIF_MESSAGE, NIF_TIP, NIM_ADD, NIM_DELETE, NOTIFYICONDATAW,
};
use windows::Win32::UI::WindowsAndMessaging::{
    AppendMenuW, CreateIconIndirect, CreatePopupMenu, CreateWindowExW, DefWindowProcW,
    DestroyIcon, DestroyMenu, DestroyWindow, DispatchMessageW, GetCursorPos, GetMessageW,
    LoadIconW, PostQuitMessage, RegisterClassW, SetForegroundWindow, TrackPopupMenu,
    TranslateMessage, CW_USEDEFAULT, HICON, ICONINFO, IDI_APPLICATION, MF_CHECKED, MF_SEPARATOR,
    MF_STRING, MF_UNCHECKED, MSG, TPM_BOTTOMALIGN, TPM_LEFTALIGN, TPM_RIGHTBUTTON, WM_APP,
    WM_COMMAND, WM_DESTROY, WM_LBUTTONDBLCLK, WM_RBUTTONUP, WNDCLASSW, WS_OVERLAPPEDWINDOW,
};

use crate::autostart;

const WM_TRAY_ICON: u32 = WM_APP + 42;
const CMD_TOGGLE_SHOW: usize = 1001;
const CMD_AUTO_HIDE: usize = 1002;
const CMD_RECENTER: usize = 1003;
const CMD_AUTOSTART: usize = 1004;
const CMD_DISCORD_RPC: usize = 1006;
const CMD_DOWNLOAD_UPDATE: usize = 1007;
const CMD_QUIT: usize = 1005;

#[derive(Debug, Clone, Copy)]
pub enum TrayAction {
    ToggleShow,
    ToggleAutoHide,
    ToggleDiscordRpc,
    Recenter,
    DownloadUpdate,
    Quit,
}

struct TrayContext {
    callback: Box<dyn Fn(TrayAction) + Send + Sync>,
    auto_hide: Arc<AtomicBool>,
    visible: Arc<AtomicBool>,
    discord_rpc: Arc<AtomicBool>,
    pending_update: Arc<Mutex<Option<(String, String)>>>,
}

static TRAY_CTX: OnceLock<TrayContext> = OnceLock::new();

fn to_wide(s: &str) -> Vec<u16> {
    s.encode_utf16().chain(std::iter::once(0)).collect()
}

/// Generates a crisp 32x32 purple-to-pink rounded SuperMusic tray icon in memory.
unsafe fn create_supermusic_tray_icon() -> Option<HICON> {
    const SIZE: i32 = 32;
    let bmi = BITMAPINFO {
        bmiHeader: BITMAPINFOHEADER {
            biSize: std::mem::size_of::<BITMAPINFOHEADER>() as u32,
            biWidth: SIZE,
            biHeight: -SIZE, // top-down
            biPlanes: 1,
            biBitCount: 32,
            biCompression: BI_RGB.0,
            ..Default::default()
        },
        ..Default::default()
    };

    let mut bits_ptr: *mut std::ffi::c_void = std::ptr::null_mut();
    let hbm_color: HBITMAP =
        CreateDIBSection(None, &bmi, DIB_RGB_COLORS, &mut bits_ptr, None, 0).ok()?;
    if bits_ptr.is_null() {
        let _ = DeleteObject(hbm_color);
        return None;
    }

    let pixels = std::slice::from_raw_parts_mut(bits_ptr as *mut u32, (SIZE * SIZE) as usize);
    let half = (SIZE as f32) * 0.5;
    let rad = 14.2_f32;

    for y in 0..SIZE {
        for x in 0..SIZE {
            let fx = (x as f32) + 0.5;
            let fy = (y as f32) + 0.5;
            let dx = fx - half;
            let dy = fy - half;
            let dist = (dx * dx + dy * dy).sqrt();

            let alpha = ((rad - dist + 0.8).clamp(0.0, 1.0) * 255.0) as u8;
            if alpha == 0 {
                pixels[(y * SIZE + x) as usize] = 0;
                continue;
            }

            // Diagonal vibrant violet -> magenta gradient
            let t = ((fx + fy) / (SIZE as f32 * 2.0)).clamp(0.0, 1.0);
            let mut r = (139.0 + (236.0 - 139.0) * t) as u8;
            let mut g = (92.0 + (72.0 - 92.0) * t) as u8;
            let mut b = (246.0 + (153.0 - 246.0) * t) as u8;

            // Crisp white 3-bar equalizer symbol inside the circle
            let in_bar1 = (8.5..=11.5).contains(&fx) && (13.0..=23.0).contains(&fy);
            let in_bar2 = (14.5..=17.5).contains(&fx) && (8.5..=23.0).contains(&fy);
            let in_bar3 = (20.5..=23.5).contains(&fx) && (11.0..=23.0).contains(&fy);
            if in_bar1 || in_bar2 || in_bar3 {
                r = 255;
                g = 255;
                b = 255;
            }

            let a = alpha as u32;
            pixels[(y * SIZE + x) as usize] =
                (a << 24) | ((r as u32) << 16) | ((g as u32) << 8) | (b as u32);
        }
    }

    let mask_bytes = vec![0u8; ((SIZE * SIZE) / 8) as usize];
    let hbm_mask = CreateBitmap(SIZE, SIZE, 1, 1, Some(mask_bytes.as_ptr().cast()));

    let icon_info = ICONINFO {
        fIcon: BOOL(1),
        xHotspot: 0,
        yHotspot: 0,
        hbmMask: hbm_mask,
        hbmColor: hbm_color,
    };

    let hicon = CreateIconIndirect(&icon_info).ok();
    let _ = DeleteObject(hbm_color);
    let _ = DeleteObject(hbm_mask);
    hicon
}

unsafe extern "system" fn tray_wnd_proc(
    hwnd: HWND,
    msg: u32,
    wparam: WPARAM,
    lparam: LPARAM,
) -> LRESULT {
    match msg {
        WM_TRAY_ICON => {
            let mouse_msg = (lparam.0 & 0xFFFF) as u32;
            if mouse_msg == WM_RBUTTONUP {
                show_context_menu(hwnd);
            } else if mouse_msg == WM_LBUTTONDBLCLK {
                if let Some(ctx) = TRAY_CTX.get() {
                    (ctx.callback)(TrayAction::ToggleShow);
                }
            }
            LRESULT(0)
        }
        WM_COMMAND => {
            let id = wparam.0 & 0xFFFF;
            match id {
                CMD_TOGGLE_SHOW => {
                    if let Some(ctx) = TRAY_CTX.get() {
                        (ctx.callback)(TrayAction::ToggleShow);
                    }
                }
                CMD_AUTO_HIDE => {
                    if let Some(ctx) = TRAY_CTX.get() {
                        (ctx.callback)(TrayAction::ToggleAutoHide);
                    }
                }
                CMD_RECENTER => {
                    if let Some(ctx) = TRAY_CTX.get() {
                        (ctx.callback)(TrayAction::Recenter);
                    }
                }
                CMD_DISCORD_RPC => {
                    if let Some(ctx) = TRAY_CTX.get() {
                        (ctx.callback)(TrayAction::ToggleDiscordRpc);
                    }
                }
                CMD_AUTOSTART => {
                    let next = !autostart::is_enabled();
                    let _ = autostart::set_enabled(next);
                }
                CMD_DOWNLOAD_UPDATE => {
                    if let Some(ctx) = TRAY_CTX.get() {
                        (ctx.callback)(TrayAction::DownloadUpdate);
                    }
                }
                CMD_QUIT => {
                    if let Some(ctx) = TRAY_CTX.get() {
                        (ctx.callback)(TrayAction::Quit);
                    }
                    let _ = DestroyWindow(hwnd);
                }
                _ => {}
            }
            LRESULT(0)
        }
        WM_DESTROY => {
            PostQuitMessage(0);
            LRESULT(0)
        }
        _ => DefWindowProcW(hwnd, msg, wparam, lparam),
    }
}

unsafe fn show_context_menu(hwnd: HWND) {
    let Ok(hmenu) = CreatePopupMenu() else {
        return;
    };

    let (is_visible, is_auto_hide, is_discord) = TRAY_CTX
        .get()
        .map(|c| {
            (
                c.visible.load(Ordering::Relaxed),
                c.auto_hide.load(Ordering::Relaxed),
                c.discord_rpc.load(Ordering::Relaxed),
            )
        })
        .unwrap_or((false, true, true));
    let is_autostart = autostart::is_enabled();

    let lbl_toggle = to_wide(if is_visible {
        "Hide HyperOS Island"
    } else {
        "Show HyperOS Island"
    });
    let lbl_autohide = to_wide("Hide When YTM Closed");
    let lbl_discord = to_wide("Discord Rich Presence");
    let lbl_recenter = to_wide("Snap to Top-Center");
    let lbl_autostart = to_wide("Start with Windows");
    let lbl_quit = to_wide("Quit SuperMusic Island");

    let _ = AppendMenuW(hmenu, MF_STRING, CMD_TOGGLE_SHOW, PCWSTR(lbl_toggle.as_ptr()));
    let _ = AppendMenuW(
        hmenu,
        MF_STRING | if is_auto_hide { MF_CHECKED } else { MF_UNCHECKED },
        CMD_AUTO_HIDE,
        PCWSTR(lbl_autohide.as_ptr()),
    );
    let _ = AppendMenuW(
        hmenu,
        MF_STRING | if is_discord { MF_CHECKED } else { MF_UNCHECKED },
        CMD_DISCORD_RPC,
        PCWSTR(lbl_discord.as_ptr()),
    );
    let _ = AppendMenuW(
        hmenu,
        MF_STRING,
        CMD_RECENTER,
        PCWSTR(lbl_recenter.as_ptr()),
    );
    let _ = AppendMenuW(hmenu, MF_SEPARATOR, 0, PCWSTR::null());
    let _ = AppendMenuW(
        hmenu,
        MF_STRING | if is_autostart { MF_CHECKED } else { MF_UNCHECKED },
        CMD_AUTOSTART,
        PCWSTR(lbl_autostart.as_ptr()),
    );
    let _ = AppendMenuW(hmenu, MF_SEPARATOR, 0, PCWSTR::null());
    let pending_update = TRAY_CTX
        .get()
        .and_then(|c| c.pending_update.lock().ok().and_then(|g| g.clone()));
    if let Some((ver, _url)) = pending_update {
        let lbl_update = to_wide(&format!("Download Update v{}", ver));
        let _ = AppendMenuW(hmenu, MF_STRING, CMD_DOWNLOAD_UPDATE, PCWSTR(lbl_update.as_ptr()));
    }
    let _ = AppendMenuW(hmenu, MF_STRING, CMD_QUIT, PCWSTR(lbl_quit.as_ptr()));

    let mut pt = POINT::default();
    let _ = GetCursorPos(&mut pt);
    let _ = SetForegroundWindow(hwnd);
    let _ = TrackPopupMenu(
        hmenu,
        TPM_LEFTALIGN | TPM_BOTTOMALIGN | TPM_RIGHTBUTTON,
        pt.x,
        pt.y,
        0,
        hwnd,
        None,
    );
    let _ = DestroyMenu(hmenu);
}

pub fn spawn_tray<F>(
    visible: Arc<AtomicBool>,
    auto_hide: Arc<AtomicBool>,
    discord_rpc: Arc<AtomicBool>,
    pending_update: Arc<Mutex<Option<(String, String)>>>,
    on_action: F,
) where
    F: Fn(TrayAction) + Send + Sync + 'static,
{
    let _ = TRAY_CTX.set(TrayContext {
        callback: Box::new(on_action),
        auto_hide,
        visible,
        discord_rpc,
        pending_update,
    });

    thread::spawn(|| unsafe {
        let Ok(hinstance) = GetModuleHandleW(None) else {
            return;
        };
        let class_name = to_wide("SuperMusicIslandTrayClass");
        let wnd_class = WNDCLASSW {
            lpfnWndProc: Some(tray_wnd_proc),
            hInstance: hinstance.into(),
            lpszClassName: PCWSTR(class_name.as_ptr()),
            ..Default::default()
        };
        RegisterClassW(&wnd_class);

        let Ok(hwnd) = CreateWindowExW(
            Default::default(),
            PCWSTR(class_name.as_ptr()),
            PCWSTR(class_name.as_ptr()),
            WS_OVERLAPPEDWINDOW,
            CW_USEDEFAULT,
            CW_USEDEFAULT,
            CW_USEDEFAULT,
            CW_USEDEFAULT,
            None,
            None,
            hinstance,
            None,
        ) else {
            return;
        };

        let custom_icon = create_supermusic_tray_icon();
        let hicon = custom_icon
            .unwrap_or_else(|| LoadIconW(None, IDI_APPLICATION).unwrap_or_default());

        let mut nid = NOTIFYICONDATAW {
            cbSize: std::mem::size_of::<NOTIFYICONDATAW>() as u32,
            hWnd: hwnd,
            uID: 1,
            uFlags: NIF_ICON | NIF_MESSAGE | NIF_TIP,
            uCallbackMessage: WM_TRAY_ICON,
            hIcon: hicon,
            ..Default::default()
        };

        let tip = "SuperMusic HyperOS Island (Right-click for options)";
        for (i, ch) in tip.encode_utf16().take(127).enumerate() {
            nid.szTip[i] = ch;
        }

        let _ = Shell_NotifyIconW(NIM_ADD, &nid);

        let mut msg = MSG::default();
        while GetMessageW(&mut msg, None, 0, 0).as_bool() {
            let _ = TranslateMessage(&msg);
            DispatchMessageW(&msg);
        }

        let _ = Shell_NotifyIconW(NIM_DELETE, &nid);
        if let Some(icon) = custom_icon {
            let _ = DestroyIcon(icon);
        }
    });
}
