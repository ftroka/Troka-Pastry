package al.troka.web;

import al.troka.domain.AppUser;
import al.troka.domain.Role;
import al.troka.dto.Dtos.*;
import al.troka.repo.UserRepository;
import al.troka.security.JwtService;
<<<<<<< HEAD
=======
import al.troka.security.LoginAttemptService;
import jakarta.servlet.http.HttpServletRequest;
>>>>>>> origin/main
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class AuthController {

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
<<<<<<< HEAD

    public AuthController(UserRepository users, PasswordEncoder encoder, JwtService jwt) {
        this.users = users;
        this.encoder = encoder;
        this.jwt = jwt;
=======
    private final LoginAttemptService attempts;

    public AuthController(UserRepository users, PasswordEncoder encoder, JwtService jwt, LoginAttemptService attempts) {
        this.users = users;
        this.encoder = encoder;
        this.jwt = jwt;
        this.attempts = attempts;
>>>>>>> origin/main
    }

    @PostMapping("/auth/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest req) {
        if (users.existsByEmailIgnoreCase(req.email())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ky email është i regjistruar tashmë");
        }
        AppUser u = new AppUser();
        u.setFullName(req.fullName().trim());
        u.setEmail(req.email().trim().toLowerCase());
        u.setPhone(req.phone());
        u.setPasswordHash(encoder.encode(req.password()));
        u.setRole(Role.CUSTOMER);
        users.save(u);
        return response(u);
    }

    @PostMapping("/auth/login")
<<<<<<< HEAD
    public AuthResponse login(@Valid @RequestBody LoginRequest req) {
        AppUser u = users.findByEmailIgnoreCase(req.email().trim())
                .filter(x -> encoder.matches(req.password(), x.getPasswordHash()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Email ose fjalëkalim i gabuar"));
=======
    public AuthResponse login(@Valid @RequestBody LoginRequest req, HttpServletRequest http) {
        String key = req.email().trim().toLowerCase() + "|" + http.getRemoteAddr();
        if (attempts.isBlocked(key)) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Shumë përpjekje të gabuara. Provoni përsëri pas 15 minutash");
        }
        AppUser u = users.findByEmailIgnoreCase(req.email().trim())
                .filter(x -> encoder.matches(req.password(), x.getPasswordHash()))
                .orElse(null);
        if (u == null) {
            attempts.recordFailure(key);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Email ose fjalëkalim i gabuar");
        }
        attempts.reset(key);
>>>>>>> origin/main
        return response(u);
    }

    @GetMapping("/me")
    public AuthResponse me(Authentication auth) {
        AppUser u = users.findByEmailIgnoreCase(auth.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        return new AuthResponse(null, u.getFullName(), u.getEmail(), u.getRole());
    }

    private AuthResponse response(AppUser u) {
        return new AuthResponse(jwt.generate(u.getEmail(), u.getRole().name()), u.getFullName(), u.getEmail(), u.getRole());
    }
}
