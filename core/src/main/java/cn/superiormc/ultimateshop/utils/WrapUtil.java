package cn.superiormc.ultimateshop.utils;

import cn.superiormc.ultimateshop.managers.ConfigManager;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class WrapUtil {

    private static final Pattern WRAP_COLOR_TOKEN = Pattern.compile(
        "§[xX](?:§[0-9A-Fa-f]){6}|[&§]#[0-9A-Fa-f]{6}|[&§][0-9A-Fa-fK-Ok-oRr]");

    private WrapUtil() {
    }

    public static int getGlyphWidth(int code) {
        return getStyledGlyphWidth(code, false);
    }

    public static int getOreGlyphWidth(int code) {
        return (int) getOreGlyphWidth(code, false);
    }

    public static double getOreGlyphWidth(int code, boolean bold) {
        return ConfigManager.configManager.getGlyphWidth(code, true, bold);
    }

    private static int getStyledGlyphWidth(int code, boolean bold) {
        return (int) ConfigManager.configManager.getGlyphWidth(code, false, bold);
    }

    public static boolean isEnglishWordCharacter(int value) {
        return value >= 'A' && value <= 'Z'
            || value >= 'a' && value <= 'z'
            || value >= '0' && value <= '9'
            || value == '\''
            || value == '\u2019'
            || value == '-'
            || value == '_';
    }

    public static int getTextWidth(String value) {
        int width = 0;
        int maximum = 0;
        boolean bold = false;
        Matcher matcher = WRAP_COLOR_TOKEN.matcher(value);
        for (int i = 0; i < value.length();) {
            if (matcher.region(i, value.length()).lookingAt()) {
                String token = matcher.group();
                bold = isWrapFormatToken(token)
                    && (bold || Character.toLowerCase(token.charAt(1)) == 'l');
                i = matcher.end();
                continue;
            }
            int code = value.codePointAt(i);
            i += Character.charCount(code);
            if (code == '\n') {
                maximum = Math.max(maximum, width);
                width = 0;
            } else {
                width += getStyledGlyphWidth(code, bold);
            }
        }
        return Math.max(maximum, width);
    }

    // Wrap legacy text by visible code points; nonpositive limits leave the input unchanged.
    public static List<String> wrapKeepColor(String text, int maxLength) {
        return wrapText(text, maxLength, false);
    }

    // Wrap legacy text by estimated default-font pixels, including the active bold style.
    public static List<String> wrapByWidth(String text, int maxWidth) {
        return wrapText(text, maxWidth, true);
    }

    private static List<String> wrapText(String text, int maximum, boolean pixels) {
        List<String> result = new ArrayList<>();
        if (text == null || text.isEmpty() || maximum <= 0) {
            result.add(text == null ? "" : text);
            return result;
        }
        if (TextUtil.GRADIENT_PATTERN.matcher(text).find()) {
            text = TextUtil.applyGradients(text, CommonUtil.getMajorVersion(16));
        }
        text = text.replace("\r\n", "\n").replace('\r', '\n');

        // Keep raw offsets and the style before each code point so trimmed spaces cannot lose formatting.
        int[] offsets = new int[text.length() + 1];
        int[] values = new int[text.length()];
        int[] widths = new int[text.length()];
        String[] prefixes = new String[text.length()];
        String style = "";
        String styleBeforeRaw = "";
        boolean bold = false;
        int rawStart = 0;
        int count = 0;
        Matcher matcher = WRAP_COLOR_TOKEN.matcher(text);
        for (int index = 0; index < text.length();) {
            if (matcher.region(index, text.length()).lookingAt()) {
                String token = matcher.group();
                if (isWrapFormatToken(token)) {
                    if (!style.toLowerCase(Locale.ROOT).contains(token.toLowerCase(Locale.ROOT))) {
                        style += token;
                    }
                    bold = bold || Character.toLowerCase(token.charAt(1)) == 'l';
                } else {
                    style = token;
                    bold = false;
                }
                index = matcher.end();
                continue;
            }
            int code = text.codePointAt(index);
            offsets[count] = rawStart;
            values[count] = code;
            widths[count] = pixels ? getStyledGlyphWidth(code, bold) : 1;
            prefixes[count] = styleBeforeRaw;
            count++;
            index += Character.charCount(code);
            rawStart = index;
            styleBeforeRaw = style;
        }
        offsets[count] = text.length();
        if (count == 0) {
            result.add(text);
            return result;
        }

        int paragraphStart = 0;
        for (int end = 0; end <= count; end++) {
            if (end < count && values[end] != '\n') {
                continue;
            }
            if (paragraphStart == end) {
                result.add("");
            }
            int start = paragraphStart;
            while (start < end) {
                int lineEnd = findWrapEnd(values, widths, start, end, maximum);
                int visibleEnd = lineEnd;
                if (lineEnd < end) {
                    while (visibleEnd > start && Character.isWhitespace(values[visibleEnd - 1])) {
                        visibleEnd--;
                    }
                }
                String prefix = start == 0 ? "" : prefixes[start];
                result.add(prefix + text.substring(offsets[start], offsets[visibleEnd]));
                start = lineEnd;
                if (lineEnd < end) {
                    while (start < end && Character.isWhitespace(values[start])) {
                        start++;
                    }
                }
            }
            paragraphStart = end + 1;
        }
        return result;
    }

    private static int findWrapEnd(int[] values, int[] widths, int start, int end, int maximum) {
        long used = 0;
        int index = start;
        while (index < end) {
            int tokenEnd = index + 1;
            long tokenWidth = widths[index];
            if (isEnglishWordCharacter(values[index])) {
                while (tokenEnd < end && isEnglishWordCharacter(values[tokenEnd])) {
                    tokenWidth += widths[tokenEnd];
                    tokenEnd++;
                }
            }
            if (index > start && used + tokenWidth > maximum) {
                return index;
            }
            used += tokenWidth;
            index = tokenEnd;
        }
        return end;
    }

    private static boolean isWrapFormatToken(String token) {
        if (token.length() != 2) {
            return false;
        }
        char code = Character.toLowerCase(token.charAt(1));
        return code >= 'k' && code <= 'o';
    }
}
