package al.troka.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * Internal invoice created from an order. It is a snapshot: later changes to the order,
 * the products or the shop details do not change an issued invoice.
 *
 * Fiscal fields (fiscalStatus / fiscalNivf / fiscalQrUrl) stay empty until a connection to the
 * tax authority's fiscalization system (CIS) is added. Until then this is NOT a fiscal invoice.
 */
@Entity
@Table(name = "invoice")
public class Invoice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Format YYYY/NNNNNN, numbered per year with no gaps. */
    @Column(nullable = false, unique = true)
    private String number;

    @Column(nullable = false, name = "invoice_year")
    private int year;

    @Column(nullable = false, name = "invoice_seq")
    private int seq;

    @Column(nullable = false, unique = true)
    private Long orderId;

    @Column(nullable = false)
    private Instant issuedAt = Instant.now();

    private String sellerName;
    private String sellerNuis;
    private String sellerAddress;

    private String buyerName;
    private String buyerPhone;
    private String buyerAddress;

    @Enumerated(EnumType.STRING)
    private PaymentMethod paymentMethod;

    @Column(precision = 5, scale = 2)
    private BigDecimal vatRate;

    @Column(precision = 12, scale = 2)
    private BigDecimal totalNet;

    @Column(precision = 12, scale = 2)
    private BigDecimal vatAmount;

    @Column(precision = 12, scale = 2)
    private BigDecimal totalGross;

    /** NOT_SUBMITTED until a fiscalization connection exists. */
    @Column(nullable = false)
    private String fiscalStatus = "NOT_SUBMITTED";
    private String fiscalNivf;
    private String fiscalQrUrl;

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @JoinColumn(name = "invoice_id")
    private List<InvoiceLine> lines = new ArrayList<>();

    public Long getId() { return id; }
    public String getNumber() { return number; }
    public void setNumber(String number) { this.number = number; }
    public int getYear() { return year; }
    public void setYear(int year) { this.year = year; }
    public int getSeq() { return seq; }
    public void setSeq(int seq) { this.seq = seq; }
    public Long getOrderId() { return orderId; }
    public void setOrderId(Long orderId) { this.orderId = orderId; }
    public Instant getIssuedAt() { return issuedAt; }
    public String getSellerName() { return sellerName; }
    public void setSellerName(String sellerName) { this.sellerName = sellerName; }
    public String getSellerNuis() { return sellerNuis; }
    public void setSellerNuis(String sellerNuis) { this.sellerNuis = sellerNuis; }
    public String getSellerAddress() { return sellerAddress; }
    public void setSellerAddress(String sellerAddress) { this.sellerAddress = sellerAddress; }
    public String getBuyerName() { return buyerName; }
    public void setBuyerName(String buyerName) { this.buyerName = buyerName; }
    public String getBuyerPhone() { return buyerPhone; }
    public void setBuyerPhone(String buyerPhone) { this.buyerPhone = buyerPhone; }
    public String getBuyerAddress() { return buyerAddress; }
    public void setBuyerAddress(String buyerAddress) { this.buyerAddress = buyerAddress; }
    public PaymentMethod getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(PaymentMethod paymentMethod) { this.paymentMethod = paymentMethod; }
    public BigDecimal getVatRate() { return vatRate; }
    public void setVatRate(BigDecimal vatRate) { this.vatRate = vatRate; }
    public BigDecimal getTotalNet() { return totalNet; }
    public void setTotalNet(BigDecimal totalNet) { this.totalNet = totalNet; }
    public BigDecimal getVatAmount() { return vatAmount; }
    public void setVatAmount(BigDecimal vatAmount) { this.vatAmount = vatAmount; }
    public BigDecimal getTotalGross() { return totalGross; }
    public void setTotalGross(BigDecimal totalGross) { this.totalGross = totalGross; }
    public String getFiscalStatus() { return fiscalStatus; }
    public void setFiscalStatus(String fiscalStatus) { this.fiscalStatus = fiscalStatus; }
    public String getFiscalNivf() { return fiscalNivf; }
    public void setFiscalNivf(String fiscalNivf) { this.fiscalNivf = fiscalNivf; }
    public String getFiscalQrUrl() { return fiscalQrUrl; }
    public void setFiscalQrUrl(String fiscalQrUrl) { this.fiscalQrUrl = fiscalQrUrl; }
    public List<InvoiceLine> getLines() { return lines; }
}
