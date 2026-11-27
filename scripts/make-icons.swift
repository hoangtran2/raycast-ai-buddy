// Renders the AI Buddy icon set into assets/: one brand tile (violet → indigo gradient) and a
// white "chat bubble" SF Symbol per command, so the set reads as one family.
// Usage (from the extension folder): swift scripts/make-icons.swift
import AppKit

func rgb(_ hex: Int) -> NSColor {
  NSColor(srgbRed: CGFloat((hex >> 16) & 0xff) / 255, green: CGFloat((hex >> 8) & 0xff) / 255,
          blue: CGFloat(hex & 0xff) / 255, alpha: 1)
}

let top = rgb(0x8B5CF6), bottom = rgb(0x4F46E5), brand = rgb(0x6D28D9), size = 512

struct Spec { let file: String; let symbol: String; let badge: String? }
let specs = [
  // Brand mark (extension + Buddy Home): a chat bubble with AI sparkles inside.
  Spec(file: "buddy.png", symbol: "bubble.left.fill", badge: "sparkles"),
  Spec(file: "buddy-home.png", symbol: "bubble.left.fill", badge: "sparkles"),
  Spec(file: "buddy-translate.png", symbol: "character.bubble.fill", badge: nil), // A/文 → translate
  Spec(file: "buddy-draft-reply.png", symbol: "ellipsis.bubble.fill", badge: nil), // … → drafting a reply
  Spec(file: "buddy-polish.png", symbol: "checkmark.bubble.fill", badge: nil), // ✓ → polished English
  Spec(file: "buddy-custom-commands.png", symbol: "plus.bubble.fill", badge: nil), // + → your own commands
  Spec(file: "buddy-models.png", symbol: "bubble.left.fill", badge: "cpu"), // chip → AI models
]

// Two-tone: the inner glyph (A/文, …, ✓) in the brand colour, the bubble in white.
func symbol(_ name: String, _ colors: [NSColor], _ points: CGFloat) -> NSImage {
  let config = NSImage.SymbolConfiguration(pointSize: points, weight: .semibold)
    .applying(NSImage.SymbolConfiguration(paletteColors: colors))
  guard let img = NSImage(systemSymbolName: name, accessibilityDescription: nil)?.withSymbolConfiguration(config)
  else { fatalError("missing SF Symbol \(name)") }
  return img
}

func draw(_ img: NSImage, maxSide: CGFloat, center: NSPoint) {
  let scale = min(maxSide / img.size.width, maxSide / img.size.height)
  let w = img.size.width * scale, h = img.size.height * scale
  img.draw(in: NSRect(x: center.x - w / 2, y: center.y - h / 2, width: w, height: h))
}

try! FileManager.default.createDirectory(atPath: "assets", withIntermediateDirectories: true)

for spec in specs {
  guard let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: size, pixelsHigh: size, bitsPerSample: 8,
                                   samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
                                   colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0) else { fatalError() }
  NSGraphicsContext.saveGraphicsState()
  NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)

  let tile = NSBezierPath(roundedRect: NSRect(x: 16, y: 16, width: size - 32, height: size - 32), xRadius: 110, yRadius: 110)
  NSGradient(starting: top, ending: bottom)!.draw(in: tile, angle: -90)

  let mid = NSPoint(x: CGFloat(size) / 2, y: CGFloat(size) / 2)
  // A plain bubble has a single layer: keep it white so the sparkles badge shows on top of it.
  draw(symbol(spec.symbol, spec.badge == nil ? [brand, .white] : [.white], 240), maxSide: 290, center: mid)
  if let badge = spec.badge {
    // Sparkles in the brand colour, sitting inside the bubble body (slightly above centre).
    draw(symbol(badge, [brand], 120), maxSide: 140, center: NSPoint(x: mid.x, y: mid.y + 14))
  }

  NSGraphicsContext.restoreGraphicsState()
  try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: "assets/\(spec.file)"))
  print("wrote assets/\(spec.file)")
}
