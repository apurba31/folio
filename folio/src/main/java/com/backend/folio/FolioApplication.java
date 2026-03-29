package com.backend.folio;

import com.backend.folio.config.FolioProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

/**
 * Main entry point for the Folio backend service.
 */
@SpringBootApplication
@EnableConfigurationProperties(FolioProperties.class)
public class FolioApplication {

	/**
	 * Boots the Spring application context.
	 *
	 * @param args runtime arguments
	 */
	public static void main(String[] args) {
		SpringApplication.run(FolioApplication.class, args);
	}

}
