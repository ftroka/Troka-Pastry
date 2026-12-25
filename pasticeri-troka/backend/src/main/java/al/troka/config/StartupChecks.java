package al.troka.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * In production (profile "prod") and on the public test site (profile "demo") the server refuses to start with the example secrets
 * that are visible in the source code. This prevents going live with a known JWT secret
 * or the default admin password.
 */
@Component
@Profile({"prod", "demo"})
public class StartupChecks {

    private static final Logger log = LoggerFactory.getLogger(StartupChecks.class);

    public StartupChecks(@Value("${troka.jwt.secret}") String jwtSecret,
                         @Value("${troka.admin.password}") String adminPassword,
                         @Value("${troka.business.nuis}") String nuis) {
        if (jwtSecret.startsWith("change-this-secret")) {
            throw new IllegalStateException(
                    "TROKA_JWT_SECRET nuk është vendosur. Vendoseni si variabël mjedisi (të paktën 32 shkronja të rastësishme).");
        }
        if ("ChangeMe123!".equals(adminPassword)) {
            throw new IllegalStateException(
                    "TROKA_ADMIN_PASSWORD është ende fjalëkalimi standard. Vendosni një fjalëkalim të ri si variabël mjedisi.");
        }
        if (nuis.startsWith("SHKRUANI")) {
            log.warn("TROKA_NUIS nuk është vendosur: faturat do të shfaqin vendin bosh për NUIS.");
        }
    }
}
