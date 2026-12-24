package al.troka.web;

import al.troka.domain.CustomerOrder;
import al.troka.dto.Dtos.OrderRequest;
import al.troka.repo.OrderRepository;
import al.troka.repo.UserRepository;
import al.troka.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService service;
    private final OrderRepository orders;
    private final UserRepository users;

    public OrderController(OrderService service, OrderRepository orders, UserRepository users) {
        this.service = service;
        this.orders = orders;
        this.users = users;
    }

    /** Anyone can order; if the customer is logged in the order is linked to their account. */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CustomerOrder create(@Valid @RequestBody OrderRequest req, Authentication auth) {
        String email = (auth == null || auth instanceof AnonymousAuthenticationToken) ? null : auth.getName();
        return service.create(req, email);
    }

    @GetMapping("/mine")
    public List<CustomerOrder> mine(Authentication auth) {
        return users.findByEmailIgnoreCase(auth.getName())
                .map(u -> orders.findByCustomerIdOrderByCreatedAtDesc(u.getId()))
                .orElse(List.of());
    }
}
