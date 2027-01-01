import AppKit
import WebKit

/// Thistle Maps for the Mac.
final class App: NSObject, NSApplicationDelegate {
    var page: Page!, window: NSWindow!, waiting: [String] = []

    func applicationDidFinishLaunching(_ n: Notification) {
        menu()
        page = Page("mac")
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1240, height: 800), styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        window.title = "Thistle Maps"
        window.isReleasedWhenClosed = false
        window.minSize = NSSize(width: 360, height: 480)
        window.contentView = page.web
        window.center()
        window.setFrameAutosaveName("main")
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        page.leave = { NSWorkspace.shared.open($0) }
        page.saved = { NSWorkspace.shared.activateFileViewerSelecting([$0]) }
        page.said = { [unowned self] m in
            guard m["op"] as? String == "theme" else { return }
            window.appearance = NSAppearance(named: m["dark"] as? Bool == false ? .aqua : .darkAqua)
        }
        waiting.forEach(page.open)
        waiting = []
    }
    func show() { window.makeKeyAndOrderFront(nil); NSApp.activate(ignoringOtherApps: true) }
    func application(_ a: NSApplication, open urls: [URL]) { for u in urls where u.scheme == "geo" { if page == nil { waiting.append(u.absoluteString) } else { show(); page.open(u.absoluteString) } } }
    func applicationShouldHandleReopen(_ a: NSApplication, hasVisibleWindows: Bool) -> Bool { show(); return true }
    func applicationShouldTerminateAfterLastWindowClosed(_ a: NSApplication) -> Bool { true }
    func applicationSupportsSecureRestorableState(_ a: NSApplication) -> Bool { true }

    @objc func find() { show(); window.makeFirstResponder(page.web); page.hear(["op": "find"]) }
    @objc func settings() { show(); page.hear(["op": "settings"]) }
    @objc func back() { page.hear(["op": "back"]) }

    func menu() {
        func item(_ t: String, _ a: Selector?, _ k: String, _ m: NSEvent.ModifierFlags = .command) -> NSMenuItem { let i = NSMenuItem(title: t, action: a, keyEquivalent: k); i.keyEquivalentModifierMask = m; return i }
        let bar = NSMenu()
        for (title, items) in [
            ("Thistle Maps", [item("About Thistle Maps", #selector(NSApplication.orderFrontStandardAboutPanel(_:)), ""), .separator(), item("Settings…", #selector(settings), ","), .separator(), item("Hide Thistle Maps", #selector(NSApplication.hide(_:)), "h"), .separator(), item("Quit Thistle Maps", #selector(NSApplication.terminate(_:)), "q")]),
            ("Edit", [item("Undo", Selector(("undo:")), "z"), item("Redo", Selector(("redo:")), "z", [.command, .shift]), .separator(), item("Cut", #selector(NSText.cut(_:)), "x"), item("Copy", #selector(NSText.copy(_:)), "c"), item("Paste", #selector(NSText.paste(_:)), "v"), item("Select All", #selector(NSText.selectAll(_:)), "a"), .separator(), item("Search the Map", #selector(find), "f")]),
            ("Go", [item("Back", #selector(back), "[")]),
            ("Window", [item("Close", #selector(NSWindow.performClose(_:)), "w"), item("Minimise", #selector(NSWindow.performMiniaturize(_:)), "m"), item("Full Screen", #selector(NSWindow.toggleFullScreen(_:)), "f", [.command, .control])]),
        ] as [(String, [NSMenuItem])] {
            let top = NSMenuItem(), m = NSMenu(title: title)
            items.forEach(m.addItem)
            top.submenu = m
            bar.addItem(top)
        }
        NSApp.mainMenu = bar
    }
}

let app = App()
NSApplication.shared.setActivationPolicy(.regular)
NSApplication.shared.delegate = app
NSApplication.shared.run()
