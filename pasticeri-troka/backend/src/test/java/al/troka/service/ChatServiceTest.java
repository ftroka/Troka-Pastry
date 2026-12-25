package al.troka.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ChatServiceTest {

    @Test
    void normalizeRemovesAlbanianLettersAndAccents() {
        assertEquals("dergesa ", ChatService.normalize("Dërgesa"));
        assertEquals("trilece ", ChatService.normalize("Trileçe"));
    }

    @Test
    void normalizeLowercases() {
        assertTrue(ChatService.normalize("ORARI I PUNES").startsWith("orari i punes"));
    }
}
