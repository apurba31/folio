package com.backend.folio;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;

@SpringBootTest
@TestPropertySource(locations = "classpath:application-test.properties")
class FolioApplicationTests {

	@Test
	void contextLoads() {
		// Verifies the Spring application context starts without errors.
		// Uses the test property source to replace Postgres/Redis with
		// H2 in-memory and disabled Redis auto-configuration.
	}

}
