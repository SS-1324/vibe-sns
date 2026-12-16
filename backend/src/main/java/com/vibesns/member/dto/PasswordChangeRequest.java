package com.vibesns.member.dto;

public record PasswordChangeRequest(String currentPassword, String newPassword) {
}
