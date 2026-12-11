package com.hazplan.spaces.repository;

import com.hazplan.spaces.model.Feature;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface FeatureRepository extends JpaRepository<Feature, Long> {

    boolean existsByName(String name);

    boolean existsByNameAndIdNot(String name, Long id);

    @Modifying
    @Query(value = "DELETE FROM space_features WHERE feature_id = :id", nativeQuery = true)
    void eliminarAsociaciones(@Param("id") Long id);
}
