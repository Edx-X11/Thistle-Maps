import CoreLocation
import WebKit
#if os(iOS)
import UIKit
#else
import AppKit
#endif

/// Hands the page its own files: the app carries the whole of Thistle Maps inside it.
final class Files: NSObject, WKURLSchemeHandler {
    private let root = Bundle.main.resourceURL!.appendingPathComponent("web").standardizedFileURL
    private let types = ["html": "text/html", "js": "text/javascript", "mjs": "text/javascript", "css": "text/css", "svg": "image/svg+xml", "png": "image/png"]
    func webView(_ v: WKWebView, start t: WKURLSchemeTask) {
        let u = t.request.url!, p = u.path.isEmpty || u.path == "/" ? "/index.html" : u.path, f = root.appendingPathComponent(p).standardizedFileURL
        guard f.path.hasPrefix(root.path + "/"), let d = try? Data(contentsOf: f) else {
            t.didReceive(HTTPURLResponse(url: u, statusCode: 404, httpVersion: nil, headerFields: nil)!)
            return t.didFinish()
        }
        t.didReceive(HTTPURLResponse(url: u, statusCode: 200, httpVersion: nil, headerFields: ["Content-Type": types[f.pathExtension] ?? "application/octet-stream", "Content-Length": String(d.count), "Access-Control-Allow-Origin": "*"])!)
        t.didReceive(d)
        t.didFinish()
    }
    func webView(_ v: WKWebView, stop t: WKURLSchemeTask) {}
}

/// The page and what it may ask of the device. Shared by the Mac and iPhone apps.
final class Page: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, WKDownloadDelegate, CLLocationManagerDelegate {
    static let home = "thistlemaps://app/"
    let web: WKWebView
    /// Opens a link outside the app, and says a file has been saved.
    var leave: (URL) -> Void = { _ in }
    var saved: (URL) -> Void = { _ in }
    var said: ([String: Any]) -> Void = { _ in }
    private var places: [ObjectIdentifier: URL] = [:], waiting: String?, ready = false
    private let spot = CLLocationManager()

    init(_ system: String) {
        let c = WKWebViewConfiguration(), v = Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "0"
        c.setURLSchemeHandler(Files(), forURLScheme: "thistlemaps")
        c.applicationNameForUserAgent = "ThistleMaps/\(v) (\(system); +https://github.com/Edx-X11/Thistle-Maps)"
        #if os(iOS)
        c.allowsInlineMediaPlayback = true
        c.dataDetectorTypes = []
        #endif
        web = WKWebView(frame: .zero, configuration: c)
        super.init()
        c.userContentController.add(self, name: "shell")
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsLinkPreview = false
        spot.delegate = self
        spot.desiredAccuracy = kCLLocationAccuracyBest
        web.load(URLRequest(url: URL(string: Page.home)!))
    }

    /// For the tests: says what happened, and keeps it where they can read it.
    private func note(_ s: String) {
        FileHandle.standardError.write(Data((s + "\n").utf8))
        #if os(iOS)
        let f = URL.documentsDirectory.appendingPathComponent("check.txt"), old = (try? String(contentsOf: f, encoding: .utf8)) ?? ""
        try? (old + s + "\n").write(to: f, atomically: true, encoding: .utf8)
        #endif
    }
    func hear(_ o: [String: Any], _ done: ((Any?) -> Void)? = nil) {
        guard let d = try? JSONSerialization.data(withJSONObject: o), let s = String(data: d, encoding: .utf8) else { return }
        web.evaluateJavaScript("globalThis.ThistleShell ? ThistleShell.hear(\(s)) : false") { r, _ in done?(r) }
    }
    /// A geo: link, or any link with a place in it.
    func open(_ link: String) { if ready { hear(["op": "open", "link": link]) } else { waiting = link } }

    private func out(_ u: URL) { if ["https", "http", "tel"].contains(u.scheme ?? "") { leave(u) } }

    // MARK: getting about
    func webView(_ v: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let u = a.request.url else { return decisionHandler(.cancel) }
        if a.shouldPerformDownload { return decisionHandler(.download) }
        if u.scheme == "about" || u.scheme == "blob" || u.absoluteString.hasPrefix(Page.home) { return decisionHandler(.allow) }
        out(u)
        decisionHandler(.cancel)
    }
    func webView(_ v: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let u = a.request.url { out(u) }
        return nil
    }
    func webViewWebContentProcessDidTerminate(_ v: WKWebView) { note("the page stopped and started again"); ready = false; v.reload() }

    // MARK: files
    func webView(_ v: WKWebView, navigationAction: WKNavigationAction, didBecome d: WKDownload) { d.delegate = self }
    func webView(_ v: WKWebView, navigationResponse: WKNavigationResponse, didBecome d: WKDownload) { d.delegate = self }
    func download(_ d: WKDownload, decideDestinationUsing r: URLResponse, suggestedFilename n: String, completionHandler: @escaping (URL?) -> Void) {
        let m = FileManager.default
        #if os(iOS)
        let dir = m.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try? m.createDirectory(at: dir, withIntermediateDirectories: true)
        #else
        let dir = m.urls(for: .downloadsDirectory, in: .userDomainMask)[0]
        #endif
        let name = n.replacingOccurrences(of: "/", with: "_"), base = (name as NSString).deletingPathExtension, ext = (name as NSString).pathExtension
        var to = dir.appendingPathComponent(name), i = 2
        while m.fileExists(atPath: to.path) { to = dir.appendingPathComponent("\(base) \(i)" + (ext.isEmpty ? "" : ".\(ext)")); i += 1 }
        places[ObjectIdentifier(d)] = to
        completionHandler(to)
    }
    func downloadDidFinish(_ d: WKDownload) { if let u = places.removeValue(forKey: ObjectIdentifier(d)) { saved(u) } }

    // MARK: where it is
    func locationManagerDidChangeAuthorization(_ m: CLLocationManager) { if looking { look() } }
    private var looking = false
    private func look() {
        switch spot.authorizationStatus {
        case .notDetermined: spot.requestWhenInUseAuthorization()
        case .denied, .restricted: hear(["op": "noplace", "code": 1])
        default: spot.startUpdatingLocation()
        }
    }
    func locationManager(_ m: CLLocationManager, didUpdateLocations l: [CLLocation]) {
        if let p = l.last, p.horizontalAccuracy >= 0 { hear(["op": "place", "lat": p.coordinate.latitude, "lon": p.coordinate.longitude, "acc": p.horizontalAccuracy]) }
    }
    func locationManager(_ m: CLLocationManager, didFailWithError e: Error) { hear(["op": "noplace", "code": (e as? CLError)?.code == .denied ? 1 : 2]) }

    // MARK: what the page asks
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        guard m.frameInfo.isMainFrame, let s = m.body as? String, let b = try? JSONSerialization.jsonObject(with: Data(s.utf8)) as? [String: Any] else { return }
        switch b["op"] as? String {
        case "ready":
            ready = true
            if let w = waiting { waiting = nil; open(w) }
            if ProcessInfo.processInfo.environment["THISTLE_MAPS_CHECK"] != nil {
                note("ready")
                #if targetEnvironment(simulator)
                hear(["op": "check", "still": true]) // the simulator's pretend graphics card stops when a city is drawn
                #else
                hear(["op": "check"])
                #endif
            }
        case "note": note(b["text"] as? String ?? "")
        case "check":
            note("CHECK \(b["text"] as? String ?? "")")
            #if os(macOS)
            exit(0)
            #endif
        case "locate":
            looking = b["on"] as? Bool ?? false
            if looking { look() } else { spot.stopUpdatingLocation() }
        case "copy":
            let t = b["text"] as? String ?? ""
            #if os(iOS)
            UIPasteboard.general.string = t
            #else
            NSPasteboard.general.clearContents()
            NSPasteboard.general.setString(t, forType: .string)
            #endif
        default: said(b)
        }
    }

    #if os(macOS)
    func webView(_ v: WKWebView, runOpenPanelWith p: WKOpenPanelParameters, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let o = NSOpenPanel()
        o.canChooseDirectories = false
        o.begin { completionHandler($0 == .OK ? o.urls : nil) }
    }
    #endif
}
