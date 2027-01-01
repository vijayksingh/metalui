import SwiftUI

// Code as a glass object: a tag over numbered, tinted lines. The bezel, the screen, the tints and the bands of a diff are
// MetalCodeFace's. This is the block a canvas places for a fence of code.

/// A fence of code on a canvas. It shows code and doesn't edit it.
///
///     MetalCodeCard(code: fence.text, lang: "swift")
///     MetalCodeCard(code: patch, lang: "diff", diff: fence.classes)
///
/// Code tagged `diff` tints whole lines: a faint green band for an added one, a faint red one for a removed one, each with
/// its sign in the band's colour.
public struct MetalCodeCard: View {
    private let code: String
    private let lang: String?
    private let maxLines: Int
    private let tag: String?
    private let diff: [MetalCodeDiffClass]?

    /// - Parameters:
    ///   - lang: the language, in the tag in capitals: "swift".
    ///   - maxLines: how many lines are drawn. The tag counts them all.
    ///   - tag: the host's own words for the tag. Without them it says CODE · LANG · N LINES.
    ///   - diff: a class for each line, from the core. Without them code tagged `diff` is read here: + adds, - removes, and
    ///     +++ and --- are headers.
    public init(code: String, lang: String? = nil, maxLines: Int = MetalCodeFace.mostLines, tag: String? = nil,
                diff: [MetalCodeDiffClass]? = nil) {
        // Swift counts a Windows line end as one character, which a search for a line end passes over.
        self.code = code.replacingOccurrences(of: "\r\n", with: "\n")
        self.lang = lang
        self.maxLines = max(0, maxLines)
        self.tag = tag
        self.diff = diff
    }

    public var body: some View {
        MetalCodeFace(code, language: lang, diff: diff, maxLines: maxLines, tag: tag)
            // The face says what it is. The lines on it are its value, so they can be listened to as well.
            .accessibilityValue(shown)
    }

    private var shown: String { code.components(separatedBy: "\n").prefix(maxLines).joined(separator: "\n") }
}
