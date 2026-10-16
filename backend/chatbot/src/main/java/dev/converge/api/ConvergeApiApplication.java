package dev.converge.api;

import dev.converge.api.config.ConvergeProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableAsync
@EnableScheduling
@EnableConfigurationProperties(ConvergeProperties.class)
public class ConvergeApiApplication {

  public static void main(String[] args) {
    SpringApplication.run(ConvergeApiApplication.class, args);
  }
}
