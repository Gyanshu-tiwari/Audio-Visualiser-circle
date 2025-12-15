package com.example.audio;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class RootController {
    @GetMapping("/")
    public String index() {
        return "Audio backend is running.";
    }

    @GetMapping("/health")
    public String health() {
        return "ok";
    }
}
