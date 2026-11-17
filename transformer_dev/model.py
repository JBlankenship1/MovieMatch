#creating the model
import torch
import torch.nn as nn

class ItemTower(nn.Module):
    def __init__(self, max_genre_id=20000, embed_dim=32):
        super().__init__()
        #genre_id array, varys in length
        self.genre_embedding = nn.EmbeddingBag(num_embeddings = max_genre_id, 
                                               embedding_dim = embed_dim, mode='mean')
        
        #Merge genre vector and the popularity scalar
        #embed_dim (for genres) + 1 (for the normalized popularity float)
        self.fc = nn.Linear(embed_dim + 1, embed_dim)
        
    def forward(self, genre_ids, offsets, popularity):
        #Embed and average the genres for the batch
        genre_vec = self.genre_embedding(genre_ids, offsets)
        
        #Concatenate criteria
        x = torch.cat([genre_vec, popularity], dim=1)
        
        #Final normalized item vector
        return torch.relu(self.fc(x))