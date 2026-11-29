package al.troka.repo;

import al.troka.domain.Invoice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface InvoiceRepository extends JpaRepository<Invoice, Long> {
    List<Invoice> findAllByOrderByIdDesc();
    Optional<Invoice> findByOrderId(Long orderId);

    @Query("select coalesce(max(i.seq), 0) from Invoice i where i.year = :year")
    int maxSeqForYear(@Param("year") int year);
}
