package al.troka.domain;

/**
 * NEW        - just placed by the customer
 * CONFIRMED  - shop talked to the customer, price (incl. delivery) agreed
 * PREPARING  - being baked / prepared
 * READY      - ready for pickup or for the courier
 * DELIVERED  - handed to the customer
 * CANCELLED  - cancelled
 */
public enum OrderStatus { NEW, CONFIRMED, PREPARING, READY, DELIVERED, CANCELLED }
