package com.backend.folio.bootstrap;

import java.awt.Color;
import java.awt.Font;
import java.awt.GradientPaint;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.Locale;
import javax.imageio.ImageIO;

/**
 * Renders simple gradient “book cover” JPEGs in-process so local MinIO can be
 * populated without checked-in binary assets or external image APIs.
 */
public final class CoverPlaceholderGenerator {

    private static final int WIDTH = 400;
    private static final int HEIGHT = 600;

    private CoverPlaceholderGenerator() {}

    /**
     * Builds a JPEG image for the given storage key (hue + title derived from path).
     *
     * @param objectKey MinIO object key, e.g. {@code covers/meditations/main.jpg}
     * @return JPEG bytes
     */
    public static byte[] jpegForObjectKey(String objectKey) {
        final String slug = slugFromKey(objectKey);
        final String title = titleFromSlug(slug);
        final int hue = Math.floorMod(objectKey.hashCode(), 360);

        final BufferedImage img = new BufferedImage(WIDTH, HEIGHT, BufferedImage.TYPE_INT_RGB);
        final Graphics2D g = img.createGraphics();
        try {
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            final Color c1 = Color.getHSBColor(hue / 360f, 0.45f, 0.9f);
            final Color c2 = Color.getHSBColor(((hue + 50) % 360) / 360f, 0.55f, 0.35f);
            g.setPaint(new GradientPaint(0, 0, c1, WIDTH, HEIGHT, c2));
            g.fillRect(0, 0, WIDTH, HEIGHT);
            g.setColor(Color.WHITE);
            g.setFont(new Font(Font.SANS_SERIF, Font.BOLD, 26));
            drawWrapped(g, title, 32, 220, WIDTH - 64, 34);
            g.setFont(new Font(Font.SANS_SERIF, Font.PLAIN, 14));
            g.drawString("Folio demo cover", 32, HEIGHT - 40);
        } finally {
            g.dispose();
        }

        final ByteArrayOutputStream out = new ByteArrayOutputStream();
        try {
            if (!ImageIO.write(img, "jpg", out)) {
                throw new IllegalStateException("No JPEG ImageWriter available");
            }
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
        return out.toByteArray();
    }

    static String slugFromKey(String key) {
        final String[] parts = key.split("/");
        return parts.length >= 2 ? parts[1] : "book";
    }

    static String titleFromSlug(String slug) {
        final String[] parts = slug.split("-");
        final StringBuilder sb = new StringBuilder();
        for (String part : parts) {
            if (part.isEmpty()) {
                continue;
            }
            if (!sb.isEmpty()) {
                sb.append(' ');
            }
            sb.append(Character.toUpperCase(part.charAt(0)));
            if (part.length() > 1) {
                sb.append(part.substring(1).toLowerCase(Locale.ROOT));
            }
        }
        return !sb.isEmpty() ? sb.toString() : "Book";
    }

    private static void drawWrapped(
            Graphics2D g, String text, int x, int y, int maxWidth, int lineHeight) {
        final var fm = g.getFontMetrics();
        final String[] words = text.split("\\s+");
        StringBuilder line = new StringBuilder();
        int cy = y;
        for (String w : words) {
            final String trial = line.isEmpty() ? w : line + " " + w;
            if (fm.stringWidth(trial) <= maxWidth) {
                line = new StringBuilder(trial);
            } else {
                if (!line.isEmpty()) {
                    g.drawString(line.toString(), x, cy);
                    cy += lineHeight;
                }
                if (fm.stringWidth(w) > maxWidth) {
                    g.drawString(w, x, cy);
                    cy += lineHeight;
                    line = new StringBuilder();
                } else {
                    line = new StringBuilder(w);
                }
            }
        }
        if (!line.isEmpty()) {
            g.drawString(line.toString(), x, cy);
        }
    }
}
