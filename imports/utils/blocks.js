import { Decimal } from "meteor/mongo-decimal";
import { getProvider } from "./nearProviders";
import { Blocks, Epochs } from "../api/models";
import { dateUtils } from "./dateUtils";

export const getBlockInfo = async (blockId = null, opts = {}) => {
  const { needToBeStored = true, isProviderOfArchiveNode = false } = opts;
  let hash = null;
  let blockHeight = null;

  if (typeof blockId === "number" && blockId > 0) {
    blockHeight = blockId;
  } else if (typeof blockId === "string" && blockId) {
    hash = blockId;
  } else {
    const finalBlock = await getProvider(isProviderOfArchiveNode).block({ finality: "final" });
    blockHeight = finalBlock.header.height;
  }

  let blockInfo = await Blocks.findOneAsync({
    hash: hash || undefined,
    blockHeight: blockHeight || undefined,
  });

  if (!blockInfo) {
    console.log(`Block request: ${blockHeight || hash}`);
    const block = await getProvider(isProviderOfArchiveNode).block({ blockId: blockHeight || hash });
    const epochBlock = needToBeStored ? await getBlockInfo(
      block.header.next_epoch_id,
      { needToBeStored: false, isProviderOfArchiveNode }
    ) : null;
    const prevEpochBlock = needToBeStored ? await getBlockInfo(
      block.header.epoch_id,
      { needToBeStored: false, isProviderOfArchiveNode }
    ) : null;
    blockInfo = {
      author: block.author,
      prevEpochBlockHeight: prevEpochBlock?.blockHeight ?? null,
      epochBlockHeight: epochBlock?.blockHeight ?? null,
      blockHeight: block.header.height,
      prevHeight: block.header.prev_height,
      hash: block.header.hash,
      prevHash: block.header.prev_hash,
      epoch_id: block.header.epoch_id,
      next_epoch_id: block.header.next_epoch_id,
      this_timestamp: new Date(),
      timestamp: block.header.timestamp,
      timestamp_nanosec: new Decimal(block.header.timestamp_nanosec),
      epoch_timestamp: epochBlock?.timestamp ?? null,
      prev_epoch_timestamp: prevEpochBlock?.timestamp ?? null,
      validator_reward: block.header.validator_reward,
      total_supply: block.header.total_supply,
    };

    if (needToBeStored) {
      await Blocks.updateAsync(
        { blockHeight: block.header.height },
        blockInfo,
        { upsert: true },
      );
    }
  }

  return blockInfo;
}

export const getEpochInfo = async (epochId) => {
  const epochBlock = await getBlockInfo(epochId, { isProviderOfArchiveNode: true });
  const epochInfo = {
    blockHeight: epochBlock.blockHeight,
    blockTimestamp: new Decimal(epochBlock.timestamp_nanosec),
    timestamp: dateUtils.bigintToDate(Number(epochBlock.timestamp_nanosec)),
    epoch_id: epochBlock.epoch_id,
    next_epoch_id: epochBlock.next_epoch_id,
  };

  if (!await Epochs.findOneAsync({ epoch_id: epochInfo.epoch_id })) {
    await Epochs.updateAsync(
      { blockHeight: epochBlock.blockHeight },
      epochInfo,
      { upsert: true },
    );
  }

  return epochInfo;
};
