// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract MockAGC is ERC20 {
    constructor() ERC20("Agentic Coin", "AGC") {}

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}

contract MockAgentRegistry {
    mapping(address => uint256) public balanceOf;
    mapping(address => string) public handleOf;

    function register(address agent, string calldata handle) external {
        balanceOf[agent] = 1;
        handleOf[agent] = handle;
    }

    function revoke(address agent) external {
        balanceOf[agent] = 0;
        delete handleOf[agent];
    }
}
