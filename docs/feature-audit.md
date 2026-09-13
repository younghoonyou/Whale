# Page and action audit

This build has a sample coach directory and a FastAPI infrastructure foundation.
The backend README explicitly defers authentication, bookings, messaging,
payments, files, and the other user-data APIs. The frontend now supports local
workflows; it does not represent a draft as a server-confirmed transaction.

| Page | Working behavior |
| --- | --- |
| Welcome / role selection | Enter preview and choose a role. Sign-in controls explicitly unavailable. |
| Learner setup | Save sports, levels, objective, and preferred location. |
| Coach setup | Save fee/location draft; uploads explicitly unavailable. |
| Explore | Search and sport filters change results; editable rate/distance limits; editable preferred location; full coach/session directories; top-rated coach navigation. Sample distances remain based in Burnaby. |
| Coach details | Correct selected identity, rating, price, package selection, shared persistent favorites, selected package passed to training planner. Other descriptive content remains sample content. |
| Group details | Selected session title, coach, schedule, and price; coach navigation; personal planning. |
| Favorites | Persistent shared favorites, removal, sport filtering, empty state, selected coach navigation. |
| Training | Create, validate, reschedule, and delete personal plans; upcoming/history views. No confirmed reservation or purchased package is implied. |
| Inbox / conversation | Open each sample coach conversation; save drafts separately by coach; archive/unarchive and block/unblock. No delivery, calls, or attachments. |
| Profile / personal info | Save edited details, validate name/email/date format, cancel edits, choose bundled profile images, shared displayed name/photo. |
| Training preferences | Persist sports, custom sports, levels, and availability. |
| Notifications | Persist notification preferences. Notification delivery is not connected. |
| Account settings | Local privacy preferences, unblock conversations, confirmed local-data deletion; current-password verification and six-digit app-password changes. |
| Payment methods | Explicit mock wallet with sample cards, default selection, adding, and confirmed removal. No real card collection. |
| Reviews | Existing static sample review display. |
| Support | Styled help, safety, and legal pages with sample articles/documents, searchable FAQs, and local mock support requests. |
| Logout | Confirmation clears auth token and returns to welcome; local preferences remain until explicitly deleted. |

Local data is stored under `whale.local.v1` in AsyncStorage. Writes are serialized;
load/save errors are surfaced and failed saves can be retried. This is device-local
preview storage, not an authentication or encrypted payment storage mechanism.

Validation: TypeScript, ESLint, and component tests cover onboarding, profile
save/cancel, storage restoration/failure retry, favorites across screens, search,
filter validation, plan creation/rescheduling/history/deletion, and blocked drafts.
Native simulator/device visual testing has not been performed.

To enable live transactions, the deferred authenticated API slices and native
identity/file/payment integrations must be implemented and configured. There are
no credentials or published support/legal destinations in this repository to wire
these operations to. No backend integration is claimed by this change.


## Mock settings and app lock

The wallet, blocked profiles, and legal/help/safety content are explicitly mock
fixtures. Wallet edits, unblocking, and support drafts persist locally. Changing
the app password is functional rather than mocked.

On first launch, the app requires six-digit password creation and confirmation.
On later cold starts, and after every background/inactive transition, it requires
the password again. Locking hides the underlying page from interaction and
accessibility while keeping navigation state mounted. An in-flight verification
cannot unlock a later foreground session. Password changes require the old
password and confirmation of the new one. Five failures introduce a persisted
30-second delay; further failures increase it up to five minutes.

The password and attempt counters are stored with `react-native-keychain` in
Keychain/Keystore, separately from AsyncStorage. Secure-storage failures fail
closed. The iOS accessibility setting is `WHEN_UNLOCKED_THIS_DEVICE_ONLY`.
This is a local UI lock, not online authentication or encryption of all app data.
Deleting local preview data and logging out deliberately preserve the app lock.
There is no password-recovery bypass in this preview.

Rebuild the native app after dependency installation. iOS pods include RNKeychain.
Use the repository-required Node version (22.13+ or 24.3+) when building.
Navigation uses a native-driver slide/fade and honors Reduce Motion.
