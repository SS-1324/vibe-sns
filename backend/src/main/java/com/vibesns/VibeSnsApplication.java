package com.vibesns;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class VibeSnsApplication {

    public static void main(String[] args) {
        SpringApplication.run(VibeSnsApplication.class, args);
    }
}
