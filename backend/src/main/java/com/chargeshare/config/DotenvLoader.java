package com.chargeshare.config;

import lombok.extern.slf4j.Slf4j;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileReader;
import java.nio.charset.StandardCharsets;
import java.util.List;

/**
 * Lightweight .env file loader for Spring Boot application startup.
 * Automatically scans and loads environment variables from .env if present.
 */
@Slf4j
public class DotenvLoader {

    public static void load() {
        List<File> candidates = List.of(
                new File(".env"),
                new File("backend/.env"),
                new File("../.env")
        );

        for (File file : candidates) {
            if (file.exists() && file.isFile()) {
                log.info("[DOTENV] Loading environment configuration from: {}", file.getAbsolutePath());
                int count = 0;
                try (BufferedReader reader = new BufferedReader(new FileReader(file, StandardCharsets.UTF_8))) {
                    String line;
                    while ((line = reader.readLine()) != null) {
                        line = line.trim();
                        if (line.isEmpty() || line.startsWith("#")) {
                            continue;
                        }
                        int eqIdx = line.indexOf('=');
                        if (eqIdx > 0) {
                            String key = line.substring(0, eqIdx).trim();
                            String val = line.substring(eqIdx + 1).trim();

                            // Strip surrounding single or double quotes
                            if ((val.startsWith("\"") && val.endsWith("\"")) || (val.startsWith("'") && val.endsWith("'"))) {
                                if (val.length() >= 2) {
                                    val = val.substring(1, val.length() - 1);
                                }
                            }

                            // Only set if not already set in OS environment or system properties
                            if (System.getenv(key) == null && System.getProperty(key) == null) {
                                System.setProperty(key, val);
                                count++;
                            }
                        }
                    }
                    log.info("[DOTENV] Injected {} properties into System properties.", count);
                } catch (Exception e) {
                    log.warn("[DOTENV] Failed reading .env file from {}: {}", file.getAbsolutePath(), e.getMessage());
                }
                break;
            }
        }
    }
}

