package al.troka.dto;

import al.troka.domain.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Request/response payloads, grouped in one place. */
public final class Dtos {
    private Dtos() {}

    public record RegisterRequest(
            @NotBlank @Size(max = 120) String fullName,
            @NotBlank @Email String email,
            @Size(max = 40) String phone,
            @NotBlank @Size(min = 8, max = 100) String password) {}

    public record LoginRequest(@NotBlank String email, @NotBlank String password) {}

    public record AuthResponse(String token, String fullName, String email, Role role) {}

    public record ProductRequest(
            @NotBlank @Size(max = 160) String name,
            @Size(max = 2000) String description,
            @NotNull @DecimalMin("0.0") BigDecimal price,
            @Size(max = 500) String imageUrl,
            @Size(max = 30) String unit,
            @NotNull ProductType type,
            Long categoryId,
            Boolean available,
            Boolean featured,
            @Min(0) Integer leadTimeHours) {}

    public record CategoryRequest(@NotBlank @Size(max = 80) String name, Integer sortOrder) {}

    public record OrderItemRequest(@NotNull Long productId, @Min(1) @Max(500) int quantity) {}

    public record OrderRequest(
            @NotBlank @Size(max = 120) String customerName,
            @NotBlank @Size(max = 40) String phone,
            @NotNull DeliveryMethod deliveryMethod,
            @Size(max = 300) String address,
            @Size(max = 120) String area,
            @NotNull PaymentMethod paymentMethod,
            LocalDate wantedDate,
            @Size(max = 2000) String note,
            @NotEmpty @Valid List<OrderItemRequest> items) {}

    /** Admin edits: any field left null stays unchanged. */
    public record OrderUpdateRequest(
            OrderStatus status,
            PaymentStatus paymentStatus,
            BigDecimal deliveryFee) {}

    public record ChatRequest(@NotBlank @Size(max = 500) String message) {}

    public record ChatResponse(String reply, List<String> suggestions) {}

    public record ShopInfo(String name, String address, String phoneMobile, String phoneFixed, String hours) {}

    public record StatsResponse(long ordersToday, long newOrders, BigDecimal revenueToday, long customers) {}
}
