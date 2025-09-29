# Bulk Image Descriptor - Technical Architecture Document

## 1. Architecture design

```mermaid
graph TD
  A[CLI Application] --> B[Configuration Manager]
  A --> C[Image Processor]
  A --> D[OpenAI Client]
  A --> E[File Output Manager]
  
  B --> F[config.json]
  B --> G[.env file]
  
  C --> H[./images folder]
  
  D --> I[OpenAI GPT-4 Vision API]
  
  E --> J[Generated .txt files]
  
  subgraph "Application Layer"
    A
    B
    C
    D
    E
  end
  
  subgraph "Configuration Layer"
    F
    G
  end
  
  subgraph "Data Layer"
    H
    J
  end
  
  subgraph "External Services"
    I
  end
```

## 2. Technology Description
- Frontend: None (CLI application)
- Backend: Node.js@22 + TypeScript + OpenAI SDK
- Dependencies: dotenv, fs-extra, sharp, commander, chalk, ora

## 3. Route definitions
Not applicable - this is a CLI application without web routes.

## 4. API definitions

### 4.1 Core API

OpenAI Vision API Integration
```
POST https://api.openai.com/v1/chat/completions
```

Request:
| Param Name | Param Type | isRequired | Description |
|------------|------------|------------|-------------|
| model | string | true | GPT-4 vision model identifier |
| messages | array | true | Chat messages with image content |
| max_tokens | number | true | Maximum response tokens |
| temperature | number | false | Response creativity (0-1) |

Response:
| Param Name | Param Type | Description |
|------------|------------|-------------|
| choices | array | Generated text responses |
| usage | object | Token usage statistics |

Example Request:
```json
{
  "model": "gpt-4-vision-preview",
  "messages": [
    {
      "role": "user",
      "content": [
        {
          "type": "text",
          "text": "Describe this image for LoRA training..."
        },
        {
          "type": "image_url",
          "image_url": {
            "url": "data:image/jpeg;base64,/9j/4AAQ..."
          }
        }
      ]
    }
  ],
  "max_tokens": 300
}
```

## 5. Server architecture diagram

```mermaid
graph TD
  A[CLI Entry Point] --> B[Command Parser]
  B --> C[Configuration Loader]
  C --> D[Image Scanner]
  D --> E[Batch Processor]
  E --> F[OpenAI Service]
  F --> G[Description Generator]
  G --> H[File Writer]
  H --> I[Progress Reporter]
  
  subgraph "Application Core"
    B
    C
    D
    E
  end
  
  subgraph "Service Layer"
    F
    G
  end
  
  subgraph "Output Layer"
    H
    I
  end
```

## 6. Data model

### 6.1 Data model definition

```mermaid
erDiagram
  CONFIG ||--|| TRAINING_MODE : defines
  CONFIG ||--o{ PROMPT_TEMPLATE : contains
  IMAGE_FILE ||--|| DESCRIPTION_FILE : generates
  BATCH_JOB ||--o{ IMAGE_FILE : processes
  
  CONFIG {
    string training_mode
    object openai_settings
    object prompt_templates
    object processing_options
  }
  
  TRAINING_MODE {
    string type
    string master_prompt
    string style_description
  }
  
  PROMPT_TEMPLATE {
    string mode
    string template
    array variables
  }
  
  IMAGE_FILE {
    string filepath
    string filename
    string extension
    number size
    string status
  }
  
  DESCRIPTION_FILE {
    string filepath
    string content
    timestamp created_at
    string source_image
  }
  
  BATCH_JOB {
    number total_images
    number processed
    number successful
    number failed
    timestamp started_at
    string status
  }
```

### 6.2 Data Definition Language

Configuration Schema (config.json)
```typescript
interface Config {
  training_mode: 'style' | 'character';
  openai: {
    model: string;
    max_tokens: number;
    temperature: number;
    timeout: number;
  };
  prompts: {
    style: {
      master_prompt: string;
      style_description: string;
    };
    character: {
      master_prompt: string;
      character_description: string;
    };
  };
  processing: {
    batch_size: number;
    concurrent_requests: number;
    retry_attempts: number;
    skip_existing: boolean;
  };
  output: {
    format: string;
    include_metadata: boolean;
  };
}
```

Environment Variables (.env)
```bash
# OpenAI API Configuration
OPENAI_API_KEY=sk-your-api-key-here

# Optional: Override default settings
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_TIMEOUT=30000

# Processing Configuration
MAX_CONCURRENT_REQUESTS=3
BATCH_SIZE=10

# Logging
LOG_LEVEL=info
LOG_FILE=./logs/bulk-descriptor.log
```

Default Configuration Template
```json
{
  "training_mode": "style",
  "openai": {
    "model": "gpt-4-vision-preview",
    "max_tokens": 300,
    "temperature": 0.7,
    "timeout": 30000
  },
  "prompts": {
    "style": {
      "master_prompt": "Describe this image in detail for training a style LoRA. Focus on artistic style, color palette, composition, lighting, and visual techniques.",
      "style_description": "This is a digital artwork with vibrant colors and stylized character design typical of modern anime illustration."
    },
    "character": {
      "master_prompt": "Describe this character image for training a character LoRA. Focus on physical appearance, clothing, pose, facial features, and distinctive characteristics.",
      "character_description": "This character has distinctive features that should be preserved across different poses and scenarios."
    }
  },
  "processing": {
    "batch_size": 10,
    "concurrent_requests": 3,
    "retry_attempts": 3,
    "skip_existing": true
  },
  "output": {
    "format": "plain_text",
    "include_metadata": false
  }
}
```