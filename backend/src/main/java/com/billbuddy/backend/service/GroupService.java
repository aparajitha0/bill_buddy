package com.billbuddy.backend.service;

import com.billbuddy.backend.dto.AddMemberRequest;
import com.billbuddy.backend.dto.CreateGroupRequest;
import com.billbuddy.backend.dto.GroupResponse;
import com.billbuddy.backend.model.ExpenseGroup;
import com.billbuddy.backend.model.User;
import com.billbuddy.backend.repository.ExpenseGroupRepository;
import com.billbuddy.backend.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class GroupService {

    private final ExpenseGroupRepository groups;
    private final UserRepository users;

    public GroupService(ExpenseGroupRepository groups, UserRepository users) {
        this.groups = groups;
        this.users = users;
    }

    // Creates a group; the creator is automatically its first member.
    @Transactional
    public GroupResponse create(Long userId, CreateGroupRequest req) {
        User creator = users.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        ExpenseGroup group = new ExpenseGroup();
        group.setName(req.name().trim());
        group.setCreatedBy(creator);
        group.getMembers().add(creator);
        groups.save(group);
        return GroupResponse.from(group);
    }

    // All groups the logged-in user belongs to.
    @Transactional(readOnly = true)
    public List<GroupResponse> listForUser(Long userId) {
        return groups.findByMembersId(userId).stream()
                .map(GroupResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public GroupResponse get(Long userId, Long groupId) {
        return GroupResponse.from(getGroupForMember(userId, groupId));
    }

    // Adds an existing user (found by email) to the group. Only members can add people.
    @Transactional
    public GroupResponse addMember(Long userId, Long groupId, AddMemberRequest req) {
        ExpenseGroup group = getGroupForMember(userId, groupId);
        String email = req.email().trim().toLowerCase();
        User newMember = users.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "No user with that email. Ask them to sign up first."));
        boolean alreadyMember = group.getMembers().stream()
                .anyMatch(m -> m.getId().equals(newMember.getId()));
        if (alreadyMember) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Already a member of this group");
        }
        group.getMembers().add(newMember);
        return GroupResponse.from(group);
    }

    // Loads a group and makes sure the user is a member of it.
    // Reused later by expenses, balances and settlements.
    @Transactional(readOnly = true)
    public ExpenseGroup getGroupForMember(Long userId, Long groupId) {
        ExpenseGroup group = groups.findById(groupId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Group not found"));
        boolean isMember = group.getMembers().stream()
                .anyMatch(m -> m.getId().equals(userId));
        if (!isMember) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a member of this group");
        }
        return group;
    }
}
