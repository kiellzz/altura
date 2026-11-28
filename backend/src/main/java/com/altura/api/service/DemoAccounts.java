package com.altura.api.service;

import com.altura.api.repository.AuthRepository.AuthUser;

import java.util.Set;

public final class DemoAccounts {
    public static final String STARTUP_EMAIL = "startup.teste@altura.com";
    public static final String INVESTOR_EMAIL = "investidor.teste@altura.com";
    private static final Set<String> EMAILS = Set.of(STARTUP_EMAIL, INVESTOR_EMAIL);

    private DemoAccounts() {}

    public static boolean isDemo(AuthUser user) {
        return user != null && EMAILS.contains(user.email().trim().toLowerCase());
    }
}
