// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title WayangShieldCommit
/// @notice Anchors 32-byte SHA-256 commitments of sealed payroll intents.
///         The chain sees only the commitment: no recipient, no amount, no memo.
///         Anyone holding the sealed note can verify it against the commitment
///         offchain (SHA-256 of the ciphertext); only the key holder can open it.
contract WayangShieldCommit {
    event Committed(address indexed payer, bytes32 indexed commitment, uint256 timestamp);

    mapping(bytes32 => uint256) public committedAt;
    uint256 public totalCommitments;

    /// @notice Publish a commitment. Re-committing the same value is a no-op
    ///         that keeps the first timestamp.
    function commit(bytes32 commitment) external {
        require(commitment != bytes32(0), "empty commitment");
        if (committedAt[commitment] == 0) {
            committedAt[commitment] = block.timestamp;
            totalCommitments += 1;
            emit Committed(msg.sender, commitment, block.timestamp);
        }
    }

    function isCommitted(bytes32 commitment) external view returns (bool) {
        return committedAt[commitment] != 0;
    }
}
