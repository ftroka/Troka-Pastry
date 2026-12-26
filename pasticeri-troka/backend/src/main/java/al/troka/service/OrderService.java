package al.troka.service;

import al.troka.domain.*;
import al.troka.dto.Dtos.OrderItemRequest;
import al.troka.dto.Dtos.OrderRequest;
import al.troka.dto.Dtos.OrderUpdateRequest;
import al.troka.repo.OrderRepository;
import al.troka.repo.ProductRepository;
import al.troka.repo.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;

@Service
public class OrderService {

    private final OrderRepository orders;
    private final ProductRepository products;
    private final UserRepository users;

    public OrderService(OrderRepository orders, ProductRepository products, UserRepository users) {
        this.orders = orders;
        this.products = products;
        this.users = users;
    }

    /**
     * Creates an order. Prices always come from the database, never from the client.
     * The delivery fee is left empty: the shop calls the customer and agrees it
     * (it depends on quantity and location), then sets it in the admin panel.
     */
    @Transactional
    public CustomerOrder create(OrderRequest req, String customerEmail) {
        if (req.deliveryMethod() == DeliveryMethod.DELIVERY
                && (isBlank(req.address()) || isBlank(req.area()))) {
            throw new IllegalArgumentException("Për dërgesë duhet adresa dhe zona");
        }
        if (req.wantedDate() != null && req.wantedDate().isBefore(LocalDate.now())) {
            throw new IllegalArgumentException("Data e dëshiruar nuk mund të jetë në të kaluarën");
        }

        CustomerOrder o = new CustomerOrder();
        o.setCustomerName(req.customerName().trim());
        o.setPhone(req.phone().trim());
        o.setDeliveryMethod(req.deliveryMethod());
        o.setAddress(req.address());
        o.setArea(req.area());
        o.setPaymentMethod(req.paymentMethod());
        o.setWantedDate(req.wantedDate());
        o.setNote(req.note());
        if (customerEmail != null) {
            users.findByEmailIgnoreCase(customerEmail).ifPresent(o::setCustomer);
        }

        BigDecimal subtotal = BigDecimal.ZERO;
        for (OrderItemRequest it : req.items()) {
            Product p = products.findById(it.productId())
                    .filter(Product::isAvailable)
                    .orElseThrow(() -> new IllegalArgumentException("Produkti nuk është i disponueshëm: " + it.productId()));
            if (p.getPrice().signum() <= 0) {
                throw new IllegalArgumentException(p.getName() + " porositet me telefon (çmimi caktohet sipas porosisë)");
            }
            OrderItem item = new OrderItem();
            item.setProductId(p.getId());
            item.setProductName(p.getName());
            item.setUnit(p.getUnit());
            item.setUnitPrice(p.getPrice());
            item.setQuantity(it.quantity());
            o.addItem(item);
            subtotal = subtotal.add(item.getLineTotal());
        }
        o.setSubtotal(subtotal);
        return orders.save(o);
    }

    @Transactional
    public CustomerOrder update(Long id, OrderUpdateRequest req) {
        CustomerOrder o = orders.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Porosia nuk u gjet"));
        if (req.status() != null) o.setStatus(req.status());
        if (req.paymentStatus() != null) o.setPaymentStatus(req.paymentStatus());
        if (req.deliveryFee() != null) {
            if (o.getInvoiceId() != null) {
                throw new IllegalArgumentException("Fatura është krijuar tashmë, transporti nuk mund të ndryshohet");
            }
            if (req.deliveryFee().signum() < 0) throw new IllegalArgumentException("Tarifa nuk mund të jetë negative");
            o.setDeliveryFee(req.deliveryFee());
        }
        return o;
    }

    private static boolean isBlank(String s) { return s == null || s.isBlank(); }
}
