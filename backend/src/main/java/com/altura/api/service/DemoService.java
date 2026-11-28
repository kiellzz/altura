package com.altura.api.service;

import com.altura.api.dto.DemoResetResponse;
import com.altura.api.exception.ApiException;
import com.altura.api.repository.AuthRepository;
import com.altura.api.repository.DemoRepository;
import com.altura.api.realtime.RealtimeEvent;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class DemoService {
    private final AuthRepository authRepository;
    private final DemoRepository repository;
    private final FeedImageStorage imageStorage;
    private final RealtimeService realtimeService;

    public DemoService(AuthRepository authRepository, DemoRepository repository,
                       FeedImageStorage imageStorage, RealtimeService realtimeService) {
        this.authRepository = authRepository;
        this.repository = repository;
        this.imageStorage = imageStorage;
        this.realtimeService = realtimeService;
    }

    @Transactional
    public DemoResetResponse reset(UUID userId) {
        var user = authRepository.findById(userId).orElseThrow(() ->
                new ApiException(HttpStatus.UNAUTHORIZED, "Usuário da sessão não encontrado."));
        if (!DemoAccounts.isDemo(user)) {
            throw new ApiException(HttpStatus.FORBIDDEN,
                    "O reset está disponível somente para contas de demonstração.");
        }

        var connections = repository.connections();
        var imageKeys = repository.messageImageKeys();
        int removed = repository.resetDemoPair();
        imageKeys.forEach(imageStorage::deleteQuietly);
        connections.forEach(connection -> {
            realtimeService.sendAfterCommit(connection.startupUserId(),
                    RealtimeEvent.connectionDeleted(connection.id()));
            realtimeService.sendAfterCommit(connection.investorUserId(),
                    RealtimeEvent.connectionDeleted(connection.id()));
        });
        return new DemoResetResponse(removed,
                "Demonstração restaurada. Investimentos e conexões entre as contas de teste foram reiniciados.");
    }
}
