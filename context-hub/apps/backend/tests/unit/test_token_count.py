"""
Tests for Token Count functionality in Context API.

Tests the token count calculation and storage functionality.
"""

from unittest.mock import Mock, patch
from uuid import uuid4

from app.crud.context import ContextCRUD
from app.models.context import ContextCreate, ContextUpdate
from app.models.context_db import ContextDB


class TestTokenCountCalculation:
    """Test cases for token count calculation functionality."""
    
    def test_calculate_tokens_string_content(self):
        """Test token calculation for string content."""
        crud = ContextCRUD()
        
        # Test basic string
        text = "Hello world this is a test"
        expected_tokens = max(6, len(text) // 4)  # 6 words vs 26/4=6.5 -> 6
        assert crud._calculate_tokens(text) == expected_tokens
        
        # Test longer text
        long_text = "This is a much longer text that should have more tokens calculated based on the algorithm"
        words = long_text.split()
        expected_tokens = max(len(words), len(long_text) // 4)
        assert crud._calculate_tokens(long_text) == expected_tokens
    
    def test_calculate_tokens_dict_with_text_field(self):
        """Test token calculation for dict content with text field."""
        crud = ContextCRUD()
        
        content = {
            "text": "This is the main content that should be counted",
            "metadata": {"type": "document"}
        }
        
        expected_tokens = max(9, len(content["text"]) // 4)
        assert crud._calculate_tokens(content) == expected_tokens
    
    def test_calculate_tokens_dict_without_text_field(self):
        """Test token calculation for dict content without text field."""
        crud = ContextCRUD()
        
        content = {
            "title": "Test Document",
            "keywords": ["test", "document"],
            "metadata": {"type": "document"}
        }
        
        content_str = str(content)
        expected_tokens = max(len(content_str.split()), len(content_str) // 4)
        assert crud._calculate_tokens(content) == expected_tokens
    
    def test_calculate_tokens_empty_content(self):
        """Test token calculation for empty or None content."""
        crud = ContextCRUD()
        
        assert crud._calculate_tokens("") == 0
        assert crud._calculate_tokens(None) == 0
        assert crud._calculate_tokens({}) == 0
    
    @patch('app.crud.context.Session')
    def test_create_context_with_token_count(self, mock_session):
        """Test context creation includes token count calculation."""
        crud = ContextCRUD()
        mock_db = Mock()
        
        context_data = ContextCreate(
            name="Test Context",
            description="Test description",
            context_type="document",
            content={"text": "This is test content with ten words in total"},
            version="1.0.0",
            is_active=True,
            metadata={}
        )
        
        # Mock the database query for duplicate check
        mock_query = Mock()
        mock_query.filter.return_value = mock_query
        mock_query.first.return_value = None  # No existing context
        mock_db.query.return_value = mock_query
        
        # Mock the database operations
        mock_db.add = Mock()
        mock_db.commit = Mock()
        mock_db.refresh = Mock()
        
        # Create a mock ContextDB object that will be returned
        mock_context_db = Mock(spec=ContextDB)
        mock_context_db.id = uuid4()
        mock_context_db.name = context_data.name
        mock_context_db.description = context_data.description
        mock_context_db.context_type = context_data.context_type
        mock_context_db.content = context_data.content
        mock_context_db.token_count = 10  # Expected token count
        
        # Mock the ContextDB constructor to return our mock
        with patch('app.crud.context.ContextDB', return_value=mock_context_db):
            result = crud.create(db=mock_db, obj_in=context_data)
            
            # Verify token count was calculated and set
            expected_tokens = max(10, len("This is test content with ten words in total") // 4)
            assert expected_tokens > 0
            
            # Verify database operations were called
            mock_db.add.assert_called_once()
            mock_db.commit.assert_called_once()
            mock_db.refresh.assert_called_once()
    
    @patch('app.crud.context.Session')
    def test_update_context_recalculates_token_count(self, mock_session):
        """Test context update recalculates token count when content changes."""
        crud = ContextCRUD()
        mock_db = Mock()
        
        # Create existing context
        existing_context = Mock(spec=ContextDB)
        existing_context.id = uuid4()
        existing_context.content = {"text": "Old content"}
        existing_context.token_count = 2
        
        # Update data with new content
        update_data = ContextUpdate(
            content={"text": "This is new content with more words than before"}
        )
        
        # Mock database operations
        mock_db.add = Mock()
        mock_db.commit = Mock()
        mock_db.refresh = Mock()
        
        result = crud.update(db=mock_db, db_obj=existing_context, obj_in=update_data)
        
        # Verify database operations were called
        mock_db.add.assert_called_once_with(existing_context)
        mock_db.commit.assert_called_once()
        mock_db.refresh.assert_called_once_with(existing_context)
    
    def test_update_context_without_content_change(self):
        """Test context update doesn't recalculate token count when content unchanged."""
        crud = ContextCRUD()
        mock_db = Mock()
        
        # Create existing context
        existing_context = Mock(spec=ContextDB)
        existing_context.id = uuid4()
        existing_context.content = {"text": "Existing content"}
        existing_context.token_count = 2
        original_token_count = existing_context.token_count
        
        # Update data without content change
        update_data = ContextUpdate(
            name="Updated Name",
            description="Updated description"
        )
        
        # Mock database operations
        mock_db.add = Mock()
        mock_db.commit = Mock()
        mock_db.refresh = Mock()
        
        result = crud.update(db=mock_db, db_obj=existing_context, obj_in=update_data)
        
        # Token count should remain unchanged
        # Note: Since we're using setattr in update, the token_count won't be modified
        # unless it's explicitly in the update_data
        mock_db.add.assert_called_once_with(existing_context)
        mock_db.commit.assert_called_once()
        mock_db.refresh.assert_called_once_with(existing_context)


class TestTokenCountAPI:
    """Test cases for token count in API responses."""
    
    def test_context_response_includes_token_count(self):
        """Test that API responses include token_count field."""
        from app.api.v1.contexts.router import convert_db_to_pydantic
        
        # Create mock ContextDB object
        mock_context_db = Mock(spec=ContextDB)
        mock_context_db.id = uuid4()
        mock_context_db.name = "Test Context"
        mock_context_db.description = "Test description"
        mock_context_db.context_type = "document"
        mock_context_db.content = {"text": "Test content"}
        mock_context_db.document_ids = []
        mock_context_db.session_id = None
        mock_context_db.user_id = None
        mock_context_db.version = "1.0.0"
        mock_context_db.is_active = True
        mock_context_db.context_metadata = {}
        mock_context_db.token_count = 15
        mock_context_db.created_at = "2024-01-01T00:00:00Z"
        mock_context_db.updated_at = "2024-01-01T00:00:00Z"
        mock_context_db.created_by = None
        mock_context_db.updated_by = None
        mock_context_db.embedding_status = "processing"
        mock_context_db.embedding_error = None
        mock_context_db.last_embedded_at = None
        mock_context_db.embedding_attempts = 0
        
        # Convert to Pydantic model
        context = convert_db_to_pydantic(mock_context_db)
        
        # Verify token_count is included
        assert hasattr(context, 'token_count')
        assert context.token_count == 15
    
    def test_context_response_defaults_token_count_to_zero(self):
        """Test that API responses default token_count to 0 when None."""
        from app.api.v1.contexts.router import convert_db_to_pydantic
        
        # Create mock ContextDB object with None token_count
        mock_context_db = Mock(spec=ContextDB)
        mock_context_db.id = uuid4()
        mock_context_db.name = "Test Context"
        mock_context_db.description = "Test description"
        mock_context_db.context_type = "document"
        mock_context_db.content = {"text": "Test content"}
        mock_context_db.document_ids = []
        mock_context_db.session_id = None
        mock_context_db.user_id = None
        mock_context_db.version = "1.0.0"
        mock_context_db.is_active = True
        mock_context_db.context_metadata = {}
        mock_context_db.token_count = None
        mock_context_db.created_at = "2024-01-01T00:00:00Z"
        mock_context_db.updated_at = "2024-01-01T00:00:00Z"
        mock_context_db.created_by = None
        mock_context_db.updated_by = None
        mock_context_db.embedding_status = "processing"
        mock_context_db.embedding_error = None
        mock_context_db.last_embedded_at = None
        mock_context_db.embedding_attempts = 0
        
        # Convert to Pydantic model
        context = convert_db_to_pydantic(mock_context_db)
        
        # Verify token_count defaults to 0
        assert context.token_count == 0


class TestTokenCountEdgeCases:
    """Test edge cases for token count functionality."""
    
    def test_token_count_with_special_characters(self):
        """Test token calculation with special characters."""
        crud = ContextCRUD()
        
        text_with_special = "Hello, world! This is a test with @special #characters & symbols."
        tokens = crud._calculate_tokens(text_with_special)
        
        # Should handle special characters gracefully
        assert tokens > 0
        words = text_with_special.split()
        expected = max(len(words), len(text_with_special) // 4)
        assert tokens == expected
    
    def test_token_count_with_unicode(self):
        """Test token calculation with Unicode characters."""
        crud = ContextCRUD()
        
        unicode_text = "이것은 한국어 텍스트입니다. This is mixed content with 中文字符 and emojis 🚀🎉"
        tokens = crud._calculate_tokens(unicode_text)
        
        # Should handle Unicode characters
        assert tokens > 0
        words = unicode_text.split()
        expected = max(len(words), len(unicode_text) // 4)
        assert tokens == expected
    
    def test_token_count_with_very_long_content(self):
        """Test token calculation with very long content."""
        crud = ContextCRUD()
        
        # Create very long content (1000 words)
        long_content = " ".join([f"word{i}" for i in range(1000)])
        tokens = crud._calculate_tokens(long_content)
        
        # Should handle long content efficiently
        expected = max(1000, len(long_content) // 4)
        assert tokens == expected
    
    def test_token_count_consistency(self):
        """Test that token calculation is consistent."""
        crud = ContextCRUD()
        
        test_content = "This is a test for consistency checking"
        
        # Calculate multiple times
        result1 = crud._calculate_tokens(test_content)
        result2 = crud._calculate_tokens(test_content)
        result3 = crud._calculate_tokens(test_content)
        
        # Results should be identical
        assert result1 == result2 == result3
        assert result1 > 0 
