/**
 * fotohub — Official TypeScript SDK for the FOTOhub AI Platform.
 *
 * Provides access to image generation, video generation, music generation,
 * speech synthesis, transcription, chat/LLM completions, image analysis,
 * Stability AI tools, billing management, and webhook configuration.
 *
 * @example
 * ```typescript
 * import { FotoHub } from "fotohub";
 *
 * const client = new FotoHub({ apiKey: process.env.FOTOHUB_API_KEY! });
 *
 * // Generate an image
 * const image = await client.generateImage({
 *   prompt: "A sunset over mountains",
 * });
 * console.log(image.images[0]);
 *
 * // Chat completion (always returns one complete body — see chatStream() for
 * // why streaming is not available through this SDK)
 * const reply = await client.chat({
 *   messages: [{ role: "user", content: "Hello!" }],
 * });
 * console.log(reply.choices[0]?.message.content);
 * ```
 *
 * @packageDocumentation
 */

// Main client
export { FotoHub } from "./client.js";

// Streaming utilities
// Retained for backwards compatibility only: `chatStream()` throws a
// ValidationError before it can construct one, because
// /v1/ai/chat/completions ignores `stream: true` and returns a single JSON
// body. Consume /v1/ai/agent/stream directly for real SSE.
export { ChatStream } from "./streaming.js";

// AI Wave 1: Character Studio, Product Shot, video edit by chat, music edits
export {
  CharactersApi,
  ProductShotApi,
  ProductShotBatchesApi,
  VideoEditApi,
  MusicEditApi,
  AiWaveJobError,
  JOB_TERMINAL,
  BATCH_TERMINAL,
} from "./aiwave.js";
export { UpscaleProApi, AiVideoApi } from "./media.js";
export type {
  UpscaleProQuoteOptions,
  UpscaleProImageOptions,
  UpscaleProVideoOptions,
  AvatarConsent,
  AiVideoGenerateOptions,
  AiVideoAvatarOptions,
  AiVideoDubOptions,
} from "./media.js";
export type {
  AiWaveJob,
  AiWaveResponse,
  WaitOptions,
  ClipSelection,
  CharacterConsent,
  CharacterCreateOptions,
  CharacterUpdateOptions,
  CharacterGenerationOptions,
  ProductShotSettings,
  ProductShotQuoteOptions,
  ProductShotCreateOptions,
  ProductShotBatchItem,
  ProductShotBatchCreateOptions,
  VideoEditSessionOptions,
  VideoEditTurnOptions,
  MusicSectionOptions,
  MusicLyricsOptions,
  MusicSoundtrackOptions,
} from "./aiwave.js";

// Error classes
export {
  FotoHubError,
  AuthenticationError,
  PermissionError,
  NotFoundError,
  RateLimitError,
  InsufficientFundsError,
  // Deprecated alias for InsufficientFundsError, still exported one major
  // version: the API is prepaid in USD and has no credits. Same class object, so
  // an existing `instanceof InsufficientCreditsError` catch keeps working.
  InsufficientCreditsError,
  ValidationError,
  TimeoutError,
  NetworkError,
  ServerError,
  JobFailedError,
  JobTimeoutError,
  SaveConflictError,
  WebhookError,
  PriceChangedError,
  UrlBlockedError,
  PricingNotConfiguredError,
} from "./errors.js";

// Types — Client configuration
export type { FotoHubConfig } from "./types.js";

// Types — Image generation
export type {
  GenerateImageOptions,
  ImageResult,
  ImageMetadata,
} from "./types.js";

// Types — IDA Q 1.0 (proprietary, async)
export type {
  GenerateIdaQOptions,
  IdaQJobSubmitResult,
  IdaQJobStatus,
  GenerateIdaQ2Options,
  IdaQ2JobSubmitResult,
  IdaQ2JobStatus,
  IdaQ2Result,
} from "./types.js";

// Types — Delivery to your own bucket (`output` on generation methods)
export type {
  OutputTarget,
  Delivery,
  DeliveryRecord,
  DeliveryStatus,
  DeliveryErrorCode,
} from "./types.js";

// Types — Image editing
export type {
  EditImageOptions,
  EditResult,
} from "./types.js";

// Types — Video generation
export type {
  GenerateVideoOptions,
  VideoResult,
  PollOptions,
  GenerateSeedanceOptions,
  SeedanceResult,
  SeedanceBilling,
  SeedanceReference,
  RegisterVideoAssetResult,
} from "./types.js";

// Types — Music generation
export type {
  GenerateMusicOptions,
  MusicResult,
} from "./types.js";

// Types — SFX generation
export type {
  GenerateSfxOptions,
  SfxResult,
} from "./types.js";

// Types — Speech generation
export type {
  GenerateSpeechOptions,
  SpeechResult,
} from "./types.js";

// Types — Transcription
export type {
  TranscribeOptions,
  TranscriptionResult,
} from "./types.js";

// Types — Chat / LLM
export type {
  ChatOptions,
  ChatClaudeOptions,
  ChatBedrockOptions,
  ChatMessage,
  ChatTool,
  ChatToolCall,
  ChatResult,
  ChatChoice,
  TokenUsage,
  ChatStreamChunk,
  ChatStreamChunkChoice,
  ChatDelta,
} from "./types.js";

// Types — Image analysis
export type {
  AnalyzeImageOptions,
  AnalysisResult,
} from "./types.js";

// Types — Stability AI tools
export type {
  StabilityTool,
  StabilityOptions,
  StabilityResult,
  OutpaintPadding,
} from "./types.js";

// Types — Billing
export type {
  BillingInfo,
  BillingBalance,
  PricingCatalog,
  ApiPlan,
  CreditsInfo,
  OverageResult,
  TopupPackage,
  TopupBonusTier,
  TopupPackageList,
  TopupResult,
  TransactionOptions,
  TransactionPage,
  Transaction,
  CostOperation,
  CostEstimate,
  CostBreakdownItem,
  Invoice,
} from "./types.js";

// Types — Webhooks
export type {
  Webhook,
  CreateWebhookOptions,
  UpdateWebhookOptions,
  WebhookTestResult,
  WebhookTestErrorCode,
  WebhookLog,
} from "./types.js";

// Types — 3D Generation
export type {
  Generate3DOptions,
  ThreeDResult,
  ThreeDModelInfo,
  ThreeDPollOptions,
  ThreeDGenerationOptions,
  GarmentCategory,
  GarmentPhotoType,
  TryOnGarment,
  TryOnOptions,
  TryOnSubmitResult,
  TryOnResult,
  TryOnPollOptions,
} from "./types.js";

// Types — Tier Management
export type {
  TierCatalog,
  TierCatalogEntry,
  TierAccess,
  TierInfo,
  TierLimits,
  TierUsage,
  TierWallet,
  TierComparison,
  TierComparisonRow,
  WalletInfo,
  EnterpriseApplication,
} from "./types.js";

// Types — Gabriel orchestration & translation
export type {
  GabrielClassifyOptions,
  GabrielContext,
  GabrielResult,
  GabrielSuggestOptions,
  GabrielSuggestion,
  GabrielRecommendOptions,
  GabrielRecommendation,
  TranslateOptions,
  TranslateResult,
  CreateVideoProjectOptions,
  VideoProjectAspect,
  VideoMediaInput,
  VideoProjectMedia,
  VideoProjectDigest,
  VideoProjectVersion,
  VideoProject,
  VideoProjectSummary,
  ListVideoProjectsResult,
  ApplyVideoOpsOptions,
  VideoOpResult,
  ApplyOpsResult,
  VideoDigestOptions,
  VideoDigestResult,
  VideoLintOptions,
  VideoLintFinding,
  LintResult,
  CaptureVideoOptions,
  CaptureFrame,
  CaptureSheet,
  CaptureResult,
  RenderVideoOptions,
  RenderFormat,
  VideoJobBilling,
  VideoJobStatus,
  VideoJob,
  WaitForVideoJobOptions,
  AutoEditOptions,
  AutoEditToggles,
  AutoEditJob,
  AutoEditStage,
  AutoEditUsage,
  ApplyAutoEditOptions,
  ApplyAutoEditResult,
  VideoLintSeverity,
  VideoOpsCatalog,
  VideoSourceRef,
  DetectScenesOptions,
  DetectSilenceOptions,
  DetectBeatsOptions,
  TranscribeVideoOptions,
  VideoAnalysisResult,
  VideoTranscribeJob,
} from "./types.js";

// Types — Video timeline operations (generated from the operation catalog)
export type { OpIntent } from "./ops.generated.js";

// Types — Models
export type { Model } from "./types.js";

// Types — API envelope
export type { ApiResponse, ApiError } from "./types.js";

// Types — Internal (for advanced use)
export type { RequestOptions } from "./types.js";
