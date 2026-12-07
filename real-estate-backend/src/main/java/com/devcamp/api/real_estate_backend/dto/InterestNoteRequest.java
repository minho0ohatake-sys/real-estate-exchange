
package com.devcamp.api.real_estate_backend.dto;

/**
 * Nội dung ghi chú quan tâm do người dùng gửi lên.
 */
public class InterestNoteRequest {

    private String note;

    public InterestNoteRequest() {
    }

    public InterestNoteRequest(String note) {
        this.note = note;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }
}
