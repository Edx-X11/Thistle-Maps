import SwiftUI
import WebKit

/// Thistle Maps for iPhone and iPad.
@main struct Maps: App {
    @State private var page = Page("ios")
    @State private var dark = true
    @State private var back = Color(red: 0.086, green: 0.047, blue: 0.071)
    var body: some Scene {
        WindowGroup {
            Web(page: page).ignoresSafeArea().background(back.ignoresSafeArea()).preferredColorScheme(dark ? .dark : .light)
                .onOpenURL { page.open($0.absoluteString) }
                .onAppear { start() }
        }
    }
    private func top() -> UIViewController? {
        var t = page.web.window?.rootViewController
        while let p = t?.presentedViewController { t = p }
        return t
    }
    private func offer(_ things: [Any]) {
        let a = UIActivityViewController(activityItems: things, applicationActivities: nil)
        a.popoverPresentationController?.sourceView = page.web
        a.popoverPresentationController?.sourceRect = CGRect(x: page.web.bounds.midX, y: page.web.bounds.maxY - 80, width: 1, height: 1)
        top()?.present(a, animated: true)
    }
    private func start() {
        page.leave = { UIApplication.shared.open($0) }
        page.saved = { offer([$0]) }
        page.said = { m in
            switch m["op"] as? String {
            case "share": if let u = URL(string: m["url"] as? String ?? "") { offer([u]) }
            case "awake": UIApplication.shared.isIdleTimerDisabled = m["on"] as? Bool ?? false
            case "theme":
                dark = m["dark"] as? Bool ?? true
                if let h = (m["bg"] as? String)?.dropFirst(), let n = Int(h, radix: 16) { back = Color(red: Double(n >> 16) / 255, green: Double(n >> 8 & 255) / 255, blue: Double(n & 255) / 255) }
            default: break
            }
        }
    }
}
struct Web: UIViewRepresentable {
    let page: Page
    func makeUIView(context: Context) -> WKWebView {
        page.web.scrollView.isScrollEnabled = false
        page.web.scrollView.contentInsetAdjustmentBehavior = .never
        page.web.isOpaque = false
        return page.web
    }
    func updateUIView(_ v: WKWebView, context: Context) {}
}
