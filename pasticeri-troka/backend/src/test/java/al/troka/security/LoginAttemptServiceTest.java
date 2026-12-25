package al.troka.security;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class LoginAttemptServiceTest {

    @Test
    void blocksAfterFiveFailures() {
        LoginAttemptService s = new LoginAttemptService();
        for (int i = 0; i < 4; i++) s.recordFailure("a@b.al|1.1.1.1");
        assertFalse(s.isBlocked("a@b.al|1.1.1.1"));
        s.recordFailure("a@b.al|1.1.1.1");
        assertTrue(s.isBlocked("a@b.al|1.1.1.1"));
    }

    @Test
    void otherUsersAreNotAffected() {
        LoginAttemptService s = new LoginAttemptService();
        for (int i = 0; i < 5; i++) s.recordFailure("a@b.al|1.1.1.1");
        assertFalse(s.isBlocked("c@d.al|1.1.1.1"));
    }

    @Test
    void successfulLoginClearsFailures() {
        LoginAttemptService s = new LoginAttemptService();
        for (int i = 0; i < 5; i++) s.recordFailure("a@b.al|1.1.1.1");
        s.reset("a@b.al|1.1.1.1");
        assertFalse(s.isBlocked("a@b.al|1.1.1.1"));
    }
}
