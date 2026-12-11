import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        PitchModBridgeViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

// iPhones without a Home button never rotate an app to portrait upside down,
// whatever Info.plist allows. When the phone is held that way (USB cable on
// top) the interface stays in portrait, so the page is told to turn itself
// around with CSS: the "flipped" class on <html>. Where the system does rotate
// (iPad, iPhones with a Home button), the interface follows and the class is
// never set.
final class PitchModBridgeViewController: CAPBridgeViewController {
    private var flipped = false
    private var loadObservation: NSKeyValueObservation?

    // Info.plist's UIStatusBarHidden only covers launch: with view
    // controller-based appearance, this is what keeps it hidden afterwards.
    override var prefersStatusBarHidden: Bool { true }

    override func viewDidLoad() {
        super.viewDidLoad()
        UIDevice.current.beginGeneratingDeviceOrientationNotifications()
        NotificationCenter.default.addObserver(
            self, selector: #selector(update),
            name: UIDevice.orientationDidChangeNotification, object: nil
        )
        // A page (re)load loses the class: set it again once it has loaded.
        loadObservation = webView?.observe(\.isLoading) { [weak self] webView, _ in
            guard !webView.isLoading else { return }
            DispatchQueue.main.async { self?.resend() }
        }
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        update()
    }

    override func viewWillTransition(to size: CGSize, with coordinator: UIViewControllerTransitionCoordinator) {
        super.viewWillTransition(to: size, with: coordinator)
        coordinator.animate(alongsideTransition: nil) { [weak self] _ in self?.update() }
    }

    @objc private func update() {
        let device = UIDevice.current.orientation
        // Face up, face down and unknown say nothing about which side is on
        // top: the current state stays.
        guard device.isPortrait || device.isLandscape,
              let scene = view.window?.windowScene else { return }
        let upsideDown = device == .portraitUpsideDown && cannotRotateUpsideDown
        // Turned upside down through landscape, the interface stays in
        // landscape. It is brought back to portrait, and once there
        // (viewWillTransition) this runs again and flips.
        if upsideDown && scene.interfaceOrientation.isLandscape {
            scene.requestGeometryUpdate(.iOS(interfaceOrientations: .portrait))
            return
        }
        let next = upsideDown && scene.interfaceOrientation == .portrait
        guard next != flipped else { return }
        flipped = next
        resend()
    }

    // An iPhone without a Home button: it has the home indicator, which leaves
    // a safe area at the bottom. Asked of the device, not of the moment of the
    // rotation, so an iPhone that does rotate doesn't flip for an instant
    // before the system turns the interface.
    private var cannotRotateUpsideDown: Bool {
        UIDevice.current.userInterfaceIdiom == .phone
            && (view.window?.safeAreaInsets.bottom ?? 0) > 0
    }

    private func resend() {
        webView?.evaluateJavaScript(
            "document.documentElement.classList.toggle('flipped', \(flipped))"
        )
    }
}
