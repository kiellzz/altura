package com.altura.api.dto;

import jakarta.validation.constraints.Size;

public record SendMessageRequest(
        @Size(max = 1000) String conteudo
) {}
