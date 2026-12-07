Summoning Arena v1.52
Requires the installed v1.51 game and existing free Cloudflare wallet.
Rewards: waves 1-4 = 1 each; wave 5 = 6; waves 6-9 = 2 each; wave 10 = 12;
waves 11-14 = 3 each; wave 15 = 18; waves 16-19 = 5 each. Total = 80.
Solo clears use authenticated, sequential, idempotent wallet receipts. Co-op clears
check shared room membership and the wave finish. Gameplay is still client simulated,
so solo clear claims and co-op host simulation are not fully cheat-proof.
Rewards awaiting network access are queued on the player's browser.
Existing accounts and balances are preserved; new wallets begin with 100 Belde.
Late-wave enemy HP growth is 18% instead of 36%; damage growth 7% instead of 13%.
No normal Leave button; result screen Back to lobby remains.
Co-op team loadout is displayed below the summoning grid.
Magic chance 0.01% per pack while Promise 1 serials remain. Otherwise choose Common
80%, Epic 18%, Legendary 2%, then uniformly within the selected rarity.
Regular/Double grade odds unchanged. No automatic grade changes from card pulls.
Existing active grades are kept until explicitly changed; new pulls are selectable
in Layout. Ownership unlocks units separately from equipped grades.
Report rules restored for the account owner and authenticated administrator only.
Co-op rules accept waves through 19. Card collection button removed from shop.
Install then run bash deploy-free-v152.sh from the repository.
No Firebase Blaze or new service account key required. Existing Cloudflare secret is reused.
