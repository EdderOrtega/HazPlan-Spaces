package com.hazplan.spaces.repository;

import com.hazplan.spaces.model.User;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    boolean existsByEmailAndRole(String email, String role);

    List<User> findAllByOrderByIdAsc();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    List<User> findByRoleOrderByIdAsc(String role);

    @Modifying(clearAutomatically = true)
    @Query("update User u set u.role = :rol where u.id = :id")
    void actualizarRol(@Param("id") Long id, @Param("rol") String rol);
}
