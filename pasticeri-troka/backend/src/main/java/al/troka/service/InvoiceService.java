package al.troka.service;

import al.troka.domain.*;
import al.troka.repo.InvoiceRepository;
import al.troka.repo.OrderRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.ZoneId;

/**
 * Creates the internal invoice for an order (one invoice per order).
 * Prices in the shop include VAT, so the net amount and the VAT are calculated from the gross total.
 */
@Service
public class InvoiceService {

    private static final ZoneId TIRANA = ZoneId.of("Europe/Tirane");

    private final InvoiceRepository invoices;
    private final OrderRepository orders;
    private final String sellerName;
    private final String sellerNuis;
    private final String sellerAddress;
    private final BigDecimal vatRate;

    public InvoiceService(InvoiceRepository invoices, OrderRepository orders,
                          @Value("${troka.business.legal-name}") String sellerName,
                          @Value("${troka.business.nuis}") String sellerNuis,
                          @Value("${troka.business.address}") String sellerAddress,
                          @Value("${troka.invoice.vat-rate}") BigDecimal vatRate) {
        this.invoices = invoices;
        this.orders = orders;
        this.sellerName = sellerName;
        this.sellerNuis = sellerNuis;
        this.sellerAddress = sellerAddress;
        this.vatRate = vatRate;
    }

    @Transactional
    public synchronized Invoice createForOrder(Long orderId) {
        var existing = invoices.findByOrderId(orderId);
        if (existing.isPresent()) return existing.get();

        CustomerOrder o = orders.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Porosia nuk u gjet"));
        if (o.getStatus() == OrderStatus.CANCELLED) {
            throw new IllegalArgumentException("Porosia është anuluar, nuk mund të krijohet faturë");
        }
        if (o.getDeliveryMethod() == DeliveryMethod.DELIVERY && o.getDeliveryFee() == null) {
            throw new IllegalArgumentException("Caktoni më parë çmimin e transportit");
        }

        Invoice inv = new Invoice();
        int year = LocalDate.now(TIRANA).getYear();
        int seq = invoices.maxSeqForYear(year) + 1;
        inv.setYear(year);
        inv.setSeq(seq);
        inv.setNumber(String.format("%d/%06d", year, seq));
        inv.setOrderId(o.getId());

        inv.setSellerName(sellerName);
        inv.setSellerNuis(sellerNuis);
        inv.setSellerAddress(sellerAddress);
        inv.setBuyerName(o.getCustomerName());
        inv.setBuyerPhone(o.getPhone());
        inv.setBuyerAddress(o.getAddress());
        inv.setPaymentMethod(o.getPaymentMethod());

        for (OrderItem it : o.getItems()) {
            inv.getLines().add(new InvoiceLine(it.getUnit() == null || it.getUnit().isBlank() ? it.getProductName() : it.getProductName() + " (" + it.getUnit() + ")", it.getQuantity(), it.getUnitPrice()));
        }
        if (o.getDeliveryFee() != null && o.getDeliveryFee().signum() > 0) {
            inv.getLines().add(new InvoiceLine("Transport", 1, o.getDeliveryFee()));
        }

        BigDecimal gross = o.getTotal().setScale(2, RoundingMode.HALF_UP);
        BigDecimal divisor = BigDecimal.ONE.add(vatRate.movePointLeft(2));
        BigDecimal net = gross.divide(divisor, 2, RoundingMode.HALF_UP);
        inv.setVatRate(vatRate);
        inv.setTotalGross(gross);
        inv.setTotalNet(net);
        inv.setVatAmount(gross.subtract(net));

        Invoice saved = invoices.save(inv);
        o.setInvoiceId(saved.getId());
        orders.save(o);
        return saved;
    }
}
