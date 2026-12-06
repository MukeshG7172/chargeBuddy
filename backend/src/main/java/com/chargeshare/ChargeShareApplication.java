package com.chargeshare;

import com.chargeshare.config.DotenvLoader;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@SpringBootApplication
@EnableScheduling
public class ChargeShareApplication {

    public static void main(String[] args) {
        DotenvLoader.load();
        SpringApplication.run(ChargeShareApplication.class, args);
    }

    @RestController
    public static class HealthController {
        @GetMapping("/api/health")
        public Map<String, Object> health() {
            return Map.of(
                    "status", "UP",
                    "platform", "Charge Buddy P2P EV Charging Platform",
                    "version", "1.0.0"
            );
        }
    }
}
