package fpt.su26.exe101.backend.modules.auth.dto.response;

import fpt.su26.exe101.backend.modules.auth.entity.Account;

public record PermissionProfileResponseDTO(
        String role,
        String email,
        String status,
        String fullName
) {
    public static PermissionProfileResponseDTO from(Account account, String fullName) {
        return new PermissionProfileResponseDTO(
                account.getRole().name(),
                account.getEmail(),
                account.getStatus(),
                fullName);
    }
}
