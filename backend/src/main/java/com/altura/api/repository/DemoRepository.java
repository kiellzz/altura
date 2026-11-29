package com.altura.api.repository;

import java.util.List;
import java.util.UUID;

public interface DemoRepository {
    List<DemoConnection> connections();
    List<String> messageImageKeys();
    int resetDemoPair();

    record DemoConnection(long id, UUID startupUserId, UUID investorUserId) {}
}
