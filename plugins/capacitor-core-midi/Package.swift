// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "CapacitorCoreMidi",
    platforms: [.iOS(.v16)],
    products: [
        .library(
            name: "CapacitorCoreMidi",
            targets: ["CoreMidiPlugin"])
    ],
    dependencies: [
        .package(name: "capacitor-ios", path: "../../node_modules/@capacitor/ios")
    ],
    targets: [
        .target(
            name: "CoreMidiPlugin",
            dependencies: [
                .product(name: "Capacitor", package: "capacitor-ios")
            ],
            path: "ios/Sources/CoreMidiPlugin")
    ]
)
