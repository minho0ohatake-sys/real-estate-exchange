
package com.devcamp.api.real_estate_backend.dto;

import java.util.List;

import com.devcamp.api.real_estate_backend.model.Notification;

/**
 * Dữ liệu trả về cho chuông thông báo.
 */
public class NotificationBellResponse {

    private long unreadCount;
    private long pendingCount;
    private List<PendingRealEstateNotice> pendingRealEstates;
    private List<Notification> notifications;

    public NotificationBellResponse(
            long unreadCount,
            long pendingCount,
            List<PendingRealEstateNotice> pendingRealEstates,
            List<Notification> notifications) {

        this.unreadCount = unreadCount;
        this.pendingCount = pendingCount;
        this.pendingRealEstates = pendingRealEstates;
        this.notifications = notifications;
    }

    public long getUnreadCount() {
        return unreadCount;
    }

    public void setUnreadCount(long unreadCount) {
        this.unreadCount = unreadCount;
    }

    public long getPendingCount() {
        return pendingCount;
    }

    public void setPendingCount(long pendingCount) {
        this.pendingCount = pendingCount;
    }

    public List<PendingRealEstateNotice> getPendingRealEstates() {
        return pendingRealEstates;
    }

    public void setPendingRealEstates(
            List<PendingRealEstateNotice> pendingRealEstates) {
        this.pendingRealEstates = pendingRealEstates;
    }

    public List<Notification> getNotifications() {
        return notifications;
    }

    public void setNotifications(List<Notification> notifications) {
        this.notifications = notifications;
    }
}
