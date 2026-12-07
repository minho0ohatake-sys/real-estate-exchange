
package com.devcamp.api.real_estate_backend.model;

import java.io.Serializable;
import java.time.LocalDate;
import java.util.Objects;

/**
 * Khóa phức hợp cho daily_post_usage.
 */
public class DailyPostUsageId implements Serializable {

    private Integer employeeId;
    private LocalDate usageDate;

    public DailyPostUsageId() {
    }

    public DailyPostUsageId(Integer employeeId, LocalDate usageDate) {
        this.employeeId = employeeId;
        this.usageDate = usageDate;
    }

    public Integer getEmployeeId() {
        return employeeId;
    }

    public void setEmployeeId(Integer employeeId) {
        this.employeeId = employeeId;
    }

    public LocalDate getUsageDate() {
        return usageDate;
    }

    public void setUsageDate(LocalDate usageDate) {
        this.usageDate = usageDate;
    }

    @Override
    public boolean equals(Object object) {
        if (this == object) {
            return true;
        }

        if (!(object instanceof DailyPostUsageId other)) {
            return false;
        }

        return Objects.equals(employeeId, other.employeeId)
                && Objects.equals(usageDate, other.usageDate);
    }

    @Override
    public int hashCode() {
        return Objects.hash(employeeId, usageDate);
    }
}
