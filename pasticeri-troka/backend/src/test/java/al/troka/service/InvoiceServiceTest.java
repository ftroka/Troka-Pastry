package al.troka.service;

import al.troka.domain.*;
import al.troka.repo.InvoiceRepository;
import al.troka.repo.OrderRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class InvoiceServiceTest {

    private InvoiceRepository invoices;
    private OrderRepository orders;
    private InvoiceService service;

    @BeforeEach
    void setUp() {
        invoices = mock(InvoiceRepository.class);
        orders = mock(OrderRepository.class);
        when(invoices.findByOrderId(1L)).thenReturn(Optional.empty());
        when(invoices.maxSeqForYear(anyInt())).thenReturn(0);
        when(invoices.save(any(Invoice.class))).thenAnswer(i -> i.getArgument(0));
        service = new InvoiceService(invoices, orders, "Pasticeri Troka", "K00000000", "Ballsh", new BigDecimal("20"));
    }

    private CustomerOrder order(DeliveryMethod method, BigDecimal fee) {
        CustomerOrder o = new CustomerOrder();
        o.setCustomerName("Test Klient");
        o.setPhone("0690000000");
        o.setDeliveryMethod(method);
        o.setDeliveryFee(fee);
        OrderItem cake = new OrderItem();
        cake.setProductName("Tortë ditëlindjeje");
        cake.setUnitPrice(new BigDecimal("1800"));
        cake.setQuantity(1);
        o.addItem(cake);
        OrderItem dessert = new OrderItem();
        dessert.setProductName("Trileçe");
        dessert.setUnitPrice(new BigDecimal("150"));
        dessert.setQuantity(4);
        o.addItem(dessert);
        o.setSubtotal(new BigDecimal("2400"));
        when(orders.findById(1L)).thenReturn(Optional.of(o));
        return o;
    }

    @Test
    void calculatesNetAndVatFromGrossTotal() {
        order(DeliveryMethod.PICKUP, null);
        Invoice inv = service.createForOrder(1L);
        assertEquals(0, new BigDecimal("2400.00").compareTo(inv.getTotalGross()));
        assertEquals(0, new BigDecimal("2000.00").compareTo(inv.getTotalNet()));
        assertEquals(0, new BigDecimal("400.00").compareTo(inv.getVatAmount()));
        assertEquals(2, inv.getLines().size());
        assertTrue(inv.getNumber().endsWith("/000001"));
    }

    @Test
    void deliveryFeeBecomesItsOwnLineAndIsIncludedInTotal() {
        order(DeliveryMethod.DELIVERY, new BigDecimal("300"));
        Invoice inv = service.createForOrder(1L);
        assertEquals(3, inv.getLines().size());
        assertEquals(0, new BigDecimal("2700.00").compareTo(inv.getTotalGross()));
    }

    @Test
    void refusesDeliveryOrderWithoutDeliveryFee() {
        order(DeliveryMethod.DELIVERY, null);
        assertThrows(IllegalArgumentException.class, () -> service.createForOrder(1L));
    }

    @Test
    void refusesCancelledOrder() {
        CustomerOrder o = order(DeliveryMethod.PICKUP, null);
        o.setStatus(OrderStatus.CANCELLED);
        assertThrows(IllegalArgumentException.class, () -> service.createForOrder(1L));
    }
}
