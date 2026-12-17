package com.hazplan.spaces.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "reservations", indexes = {
        @Index(name = "idx_reservations_space_dates", columnList = "space_id, start_date, end_date"),
        @Index(name = "idx_reservations_dates_space", columnList = "end_date, start_date, space_id"),
        @Index(name = "idx_reservations_user_date", columnList = "user_id, start_date")
})
public class Reservation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "space_id", nullable = false)
    private Space space;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date", nullable = false)
    private LocalDate endDate;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    // Los registros anteriores al guardado de tarifas conservan ambos precios en null.
    @Column(name = "daily_price", precision = 10, scale = 2, updatable = false)
    private BigDecimal dailyPrice;

    @Column(name = "total_price", precision = 13, scale = 2, updatable = false)
    private BigDecimal totalPrice;

    public Reservation() {
    }

    public Reservation(User user, Space space, LocalDate startDate, LocalDate endDate, LocalDateTime createdAt) {
        this.user = user;
        this.space = space;
        this.startDate = startDate;
        this.endDate = endDate;
        this.createdAt = createdAt;
    }

    public Reservation(User user, Space space, LocalDate startDate, LocalDate endDate, LocalDateTime createdAt,
                       BigDecimal dailyPrice, BigDecimal totalPrice) {
        this(user, space, startDate, endDate, createdAt);
        this.dailyPrice = dailyPrice;
        this.totalPrice = totalPrice;
    }

    public BigDecimal getDailyPrice() {
        return dailyPrice;
    }

    public BigDecimal getTotalPrice() {
        return totalPrice;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public Space getSpace() {
        return space;
    }

    public void setSpace(Space space) {
        this.space = space;
    }

    public LocalDate getStartDate() {
        return startDate;
    }

    public void setStartDate(LocalDate startDate) {
        this.startDate = startDate;
    }

    public LocalDate getEndDate() {
        return endDate;
    }

    public void setEndDate(LocalDate endDate) {
        this.endDate = endDate;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
