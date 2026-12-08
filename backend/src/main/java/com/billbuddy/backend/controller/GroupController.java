package com.billbuddy.backend.controller;

import com.billbuddy.backend.dto.AddMemberRequest;
import com.billbuddy.backend.dto.CreateGroupRequest;
import com.billbuddy.backend.dto.GroupResponse;
import com.billbuddy.backend.service.GroupService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/groups")
public class GroupController {

    private final GroupService groupService;

    public GroupController(GroupService groupService) {
        this.groupService = groupService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public GroupResponse create(@AuthenticationPrincipal Long userId,
                                @Valid @RequestBody CreateGroupRequest request) {
        return groupService.create(userId, request);
    }

    @GetMapping
    public List<GroupResponse> list(@AuthenticationPrincipal Long userId) {
        return groupService.listForUser(userId);
    }

    @GetMapping("/{groupId}")
    public GroupResponse get(@AuthenticationPrincipal Long userId, @PathVariable Long groupId) {
        return groupService.get(userId, groupId);
    }

    @PostMapping("/{groupId}/members")
    public GroupResponse addMember(@AuthenticationPrincipal Long userId,
                                   @PathVariable Long groupId,
                                   @Valid @RequestBody AddMemberRequest request) {
        return groupService.addMember(userId, groupId, request);
    }
}
