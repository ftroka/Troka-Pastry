package al.troka.repo;

import al.troka.domain.CustomerOrder;
import al.troka.domain.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface OrderRepository extends JpaRepository<CustomerOrder, Long> {
    List<CustomerOrder> findAllByOrderByCreatedAtDesc();
    List<CustomerOrder> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
    List<CustomerOrder> findByStatusOrderByCreatedAtDesc(OrderStatus status);
    List<CustomerOrder> findByWantedDateOrderByCreatedAtAsc(LocalDate wantedDate);
}
