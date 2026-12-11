package com.hazplan.spaces.repository;

import com.hazplan.spaces.model.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CategoryRepository extends JpaRepository<Category, Long> {

    boolean existsByTitle(String title);
}
