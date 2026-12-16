package com.hazplan.spaces.repository;

import com.hazplan.spaces.model.Space;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SpaceRepository extends JpaRepository<Space, Long> {

    @Override
    @EntityGraph(attributePaths = {"category", "features"})
    List<Space> findAll();

    @Override
    @EntityGraph(attributePaths = {"category", "features"})
    Optional<Space> findById(Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select espacio from Space espacio where espacio.id = :id")
    Optional<Space> buscarParaModificar(@Param("id") Long id);

    @Query("select espacio.id from Space espacio order by espacio.id")
    List<Long> listarIds();

    @Modifying
    @Query("update Space e set e.category = null where e.category.id = :categoriaId")
    void desvincularCategoria(@Param("categoriaId") Long categoriaId);

    boolean existsByName(String name);

    boolean existsByNameAndIdNot(String name, Long id);
}
